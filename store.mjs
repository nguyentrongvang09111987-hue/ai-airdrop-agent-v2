import pg from 'pg';
import {initialState} from './commands.mjs';
export async function createStore(cfg){
  const pool=new pg.Pool({connectionString:cfg.dbUrl,max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:15000,statement_timeout:10000});
  pool.on('error',()=>console.warn('Kết nối PostgreSQL bị gián đoạn.'));
  await pool.query(`
    CREATE TABLE IF NOT EXISTS airdrop_v2_state (
      owner_id TEXT PRIMARY KEY, state JSONB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS airdrop_v2_receipts (
      owner_id TEXT NOT NULL, update_id BIGINT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY(owner_id,update_id)
    );
  `);
  await pool.query('INSERT INTO airdrop_v2_state(owner_id,state) VALUES($1,$2) ON CONFLICT DO NOTHING',[cfg.owner,JSON.stringify(initialState())]);
  return {
    async handle(updateId,fn){
      const client=await pool.connect();
      try{
        await client.query('BEGIN');
        const row=await client.query('SELECT state FROM airdrop_v2_state WHERE owner_id=$1 FOR UPDATE',[cfg.owner]);
        const state=row.rows[0].state;
        const receipt=await client.query('INSERT INTO airdrop_v2_receipts(owner_id,update_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING update_id',[cfg.owner,updateId]);
        if(receipt.rowCount){
          await fn(state);
          await client.query('UPDATE airdrop_v2_state SET state=$2 WHERE owner_id=$1',[cfg.owner,JSON.stringify(state)]);
          await client.query("DELETE FROM airdrop_v2_receipts WHERE owner_id=$1 AND created_at < NOW()-INTERVAL '7 days'",[cfg.owner]);
        }
        await client.query('COMMIT');
      }catch(e){try{await client.query('ROLLBACK');}catch{}throw e;}
      finally{client.release();}
    },
    close:()=>pool.end()
  };
}
