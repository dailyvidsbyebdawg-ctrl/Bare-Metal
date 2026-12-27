create schema if not exists game;
revoke all on schema game from public, anon, authenticated;
create table game.streets(id uuid primary key default gen_random_uuid(), key text not null unique default encode(extensions.gen_random_bytes(18),'hex'), code text not null unique, open_until timestamptz not null, created timestamptz not null default now());
create table game.players(id uuid primary key default gen_random_uuid(), street uuid not null references game.streets on delete cascade, name text not null, look jsonb not null default '{}', secret text not null, card jsonb not null default '{}', seen timestamptz not null default now(), created timestamptz not null default now());
create index on game.players(street);
create table game.saves(player uuid not null references game.players on delete cascade, slot text not null, rev int not null default 1, at timestamptz not null default now(), data jsonb not null, primary key(player,slot));
create table game.mail(id bigint generated always as identity primary key, street uuid not null references game.streets on delete cascade, sender uuid not null references game.players on delete cascade, receiver uuid not null references game.players on delete cascade, kind text not null, body jsonb not null, at timestamptz not null default now(), taken timestamptz);
create index on game.mail(receiver) where taken is null; create index on game.mail(street); create index on game.mail(sender);
alter table game.streets enable row level security; alter table game.players enable row level security; alter table game.saves enable row level security; alter table game.mail enable row level security;

-- who is calling: a player id plus the secret only their device knows (stored hashed)
create function game.me(p uuid, s text) returns game.players language plpgsql security definer set search_path='' as $$
declare r game.players; begin select * into r from game.players where id=p and secret=encode(extensions.digest(s,'sha256'),'hex'); if r.id is null then raise exception 'not_you' using errcode='28000'; end if; return r; end $$;
create function game.newcode() returns text language sql volatile set search_path='' as $$ select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789',1+(get_byte(b,i)%31),1),'') from (select extensions.gen_random_bytes(6) b) x, generate_series(0,5) i $$;
create function game.info(pl game.players) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('me',pl.id,'key',st.key,'code',st.code,'open',st.open_until>now(),'now',now(),
  'players',(select jsonb_agg(jsonb_build_object('id',q.id,'name',q.name,'look',q.look,'card',q.card,'seen',q.seen) order by q.created) from game.players q where q.street=st.id),
  'save',(select jsonb_build_object('rev',v.rev,'at',v.at,'day',v.data->'day') from game.saves v where v.player=pl.id and v.slot='main'),
  'mail',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'from',m.sender,'kind',m.kind,'body',m.body,'at',m.at) order by m.id) from game.mail m where m.receiver=pl.id and m.taken is null),'[]'::jsonb)) from game.streets st where st.id=pl.street $$;
create function game.addplayer(st uuid, nm text, lk jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s text:=encode(extensions.gen_random_bytes(24),'hex'); r game.players; begin
 nm:=left(btrim(coalesce(nm,'')),18); if nm='' then raise exception 'need_name'; end if; if length(coalesce(lk,'{}')::text)>2000 then raise exception 'too_big'; end if;
 insert into game.players(street,name,look,secret) values(st,nm,coalesce(lk,'{}'),encode(extensions.digest(s,'sha256'),'hex')) returning * into r;
 return game.info(r)||jsonb_build_object('secret',s); end $$;

create function public.bm_create(p_name text, p_look jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare st uuid; begin perform pg_advisory_xact_lock(4417); if (select count(*) from game.streets)>=60 then raise exception 'full'; end if;
 insert into game.streets(code,open_until) values(game.newcode(),now()+interval '1 day') returning id into st; return game.addplayer(st,p_name,p_look); end $$;
-- a code works while the street is open, and it closes again as soon as someone moves in
create function public.bm_join(p_code text, p_name text, p_look jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare st game.streets; r jsonb; begin select * into st from game.streets where code=upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')) for update;
 if st.id is null or st.open_until<now() then perform pg_sleep(.6); raise exception 'no_street'; end if; if (select count(*) from game.players where street=st.id)>=4 then raise exception 'street_full'; end if;
 r:=game.addplayer(st.id,p_name,p_look); update game.streets set open_until=now() where id=st.id; return r||jsonb_build_object('open',false); end $$;
create function public.bm_hello(p uuid, s text) returns jsonb language plpgsql security definer set search_path='' as $$ declare r game.players; begin r:=game.me(p,s); update game.players set seen=now() where id=r.id; return game.info(r); end $$;
create function public.bm_open(p uuid, s text) returns jsonb language plpgsql security definer set search_path='' as $$ declare r game.players; begin r:=game.me(p,s); update game.streets set open_until=now()+interval '30 minutes', code=game.newcode() where id=r.street; return game.info(r); end $$;
create function public.bm_look(p uuid, s text, p_name text, p_look jsonb) returns jsonb language plpgsql security definer set search_path='' as $$ declare r game.players; begin r:=game.me(p,s); if length(coalesce(p_look,'{}')::text)>2000 then raise exception 'too_big'; end if; update game.players set name=coalesce(nullif(left(btrim(p_name),18),''),name), look=coalesce(p_look,look) where id=r.id returning * into r; return game.info(r); end $$;
create function public.bm_save(p uuid, s text, base int, p_data jsonb, p_card jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare r game.players; cur game.saves; n int; begin r:=game.me(p,s); if length(p_data::text)>900000 or length(coalesce(p_card,'{}')::text)>300000 then raise exception 'too_big'; end if;
 select * into cur from game.saves where player=r.id and slot='main' for update;
 if cur.player is not null and cur.rev<>base then return jsonb_build_object('conflict',true,'rev',cur.rev,'at',cur.at,'day',cur.data->'day'); end if;
 if cur.player is not null and not exists(select 1 from game.saves where player=r.id and slot='yesterday' and at>now()-interval '20 hours') then
  insert into game.saves(player,slot,rev,at,data) values(r.id,'yesterday',cur.rev,now(),cur.data) on conflict(player,slot) do update set rev=excluded.rev,at=excluded.at,data=excluded.data; end if;
 insert into game.saves(player,slot,data) values(r.id,'main',p_data) on conflict(player,slot) do update set rev=game.saves.rev+1,at=now(),data=excluded.data returning rev into n;
 update game.players set seen=now(), card=coalesce(p_card,card) where id=r.id; return jsonb_build_object('rev',n); end $$;
create function public.bm_load(p uuid, s text, p_slot text default 'main') returns jsonb language plpgsql security definer set search_path='' as $$ declare r game.players; begin r:=game.me(p,s); return (select jsonb_build_object('rev',(select rev from game.saves where player=r.id and slot='main'),'at',v.at,'data',v.data) from game.saves v where v.player=r.id and v.slot=p_slot); end $$;
create function public.bm_send(p uuid, s text, p_to uuid, p_kind text, p_body jsonb) returns bigint language plpgsql security definer set search_path='' as $$
declare r game.players; n bigint; begin r:=game.me(p,s); if not exists(select 1 from game.players where id=p_to and street=r.street) then raise exception 'not_here'; end if;
 if length(p_body::text)>20000 or length(p_kind)>20 then raise exception 'too_big'; end if; if (select count(*) from game.mail where sender=r.id and taken is null)>=60 then raise exception 'mail_full'; end if;
 delete from game.mail where street=r.street and taken<now()-interval '7 days'; insert into game.mail(street,sender,receiver,kind,body) values(r.street,r.id,p_to,p_kind,p_body) returning id into n; return n; end $$;
-- one winner: a gift or part can only be taken once
create function public.bm_take(p uuid, s text, p_id bigint) returns jsonb language plpgsql security definer set search_path='' as $$ declare r game.players; b jsonb; begin r:=game.me(p,s); update game.mail set taken=now() where id=p_id and (receiver=r.id or sender=r.id) and taken is null returning body into b; return b; end $$;
create function public.bm_out(p uuid, s text) returns jsonb language plpgsql security definer set search_path='' as $$ declare r game.players; begin r:=game.me(p,s); return coalesce((select jsonb_agg(jsonb_build_object('id',id,'to',receiver,'kind',kind,'body',body,'at',at) order by id) from game.mail where sender=r.id and taken is null),'[]'::jsonb); end $$;
create function public.bm_leave(p uuid, s text) returns boolean language plpgsql security definer set search_path='' as $$ declare r game.players; begin r:=game.me(p,s); delete from game.players where id=r.id; delete from game.streets where id=r.street and not exists(select 1 from game.players where street=r.street); return true; end $$;
do $$ declare f record; begin for f in select oid::regprocedure n, pronamespace::regnamespace::text ns from pg_proc where pronamespace='game'::regnamespace or (pronamespace='public'::regnamespace and proname like 'bm\_%') loop execute format('revoke all on function %s from public, anon, authenticated',f.n); if f.ns='public' then execute format('grant execute on function %s to anon, authenticated',f.n); end if; end loop; end $$;
-- live updates: you can only join the channel of a street whose secret key you hold
create function game.livekey(t text) returns boolean language sql stable security definer set search_path='' as $$ select t like 'st:%' and exists(select 1 from game.streets where key=substr(t,4)) $$;
grant usage on schema game to anon, authenticated; revoke all on function game.livekey(text) from public; grant execute on function game.livekey(text) to anon, authenticated;
create policy bm_hear on realtime.messages for select to anon, authenticated using (extension in ('broadcast','presence') and game.livekey((select realtime.topic())));
create policy bm_talk on realtime.messages for insert to anon, authenticated with check (extension in ('broadcast','presence') and game.livekey((select realtime.topic())));
