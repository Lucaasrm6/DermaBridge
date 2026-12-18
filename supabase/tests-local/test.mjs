import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const migration=readFileSync('supabase/migrations/20261218235116_dermabridge_beta_feedback.sql','utf8')
const a='10000000-0000-4000-8000-000000000001', b='10000000-0000-4000-8000-000000000002'
await db.exec(`
create role anon; create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;
create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
grant usage on schema auth to authenticated;
${migration}
`)
const login=async(id,anon=false)=>db.exec("set role authenticated;set request.jwt.claims='"+JSON.stringify({sub:id,is_anonymous:anon})+"'")
const table='public.dermabridge_beta_feedback'
const insert="insert into "+table+" (version,feature,rating) values ('0.3.0','camera',4)"
const count=async()=> (await db.query('select * from '+table)).rows.length
await db.exec("set role anon")
await assert.rejects(count,{code:'42501'})
await login(a,true)
await assert.rejects(db.exec(insert),{code:'42501'})
await login(a)
await db.exec(insert)
assert.equal(await count(),1)
await assert.rejects(db.exec(insert.replace(',4)',',7)')),{code:'23514'})
await assert.rejects(db.exec("update "+table+" set user_id='"+b+"'"),{code:'42501'})
await login(b)
assert.equal(await count(),0)
await db.exec('update '+table+' set rating=2; delete from '+table)
await login(a)
assert.equal((await db.query('select rating from '+table)).rows[0].rating,4)
await db.exec('update '+table+' set rating=5; delete from '+table)
assert.equal(await count(),0)
console.log('PASS RLS, anonymous access, constraints, owner, isolation, delete')
await db.close()
