import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const sql=readFileSync('supabase/migrations/20261218235906_collective_optin.sql','utf8')+readFileSync('supabase/migrations/20261219000536_cohort_refresh_guard.sql','utf8')
const id=i=>'10000000-0000-4000-8000-'+String(i).padStart(12,'0')
await db.exec(`create role anon; create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.uid')::uuid$$;
grant usage on schema auth to authenticated;
${sql}`)
const rows=async table=>(await db.query('select * from '+table)).rows
const insert="insert into db_contributions(label,features,terms,adult_opt_in) values (1,'{1,2,3,4,5,6}','beta-1',true)"
for(let i=0;i<10;i++){
 await db.exec("reset role; insert into auth.users values ('"+id(i)+"'); set role authenticated; set request.uid='"+id(i)+"';")
 assert.equal((await rows('db_contributions')).length,0)
 assert.equal((await rows('db_centroids')).length,0)
 await assert.rejects(db.exec(insert.replace('true','false')),{code:'23514'})
 await db.exec(insert)
 await assert.rejects(db.exec(insert),{code:'23505'})
}
await db.exec('set role anon')
await assert.rejects(rows('db_contributions'),{code:'42501'})
assert.equal((await rows('db_centroids')).length,1)
await db.exec('set role authenticated;delete from db_contributions')
assert.equal((await rows('db_centroids')).length,0)
await db.exec('reset role')
assert.equal((await rows('db_contributions')).length,9)
console.log('PASS cohort, isolation, consent, duplicate, withdrawal')
await db.close()

