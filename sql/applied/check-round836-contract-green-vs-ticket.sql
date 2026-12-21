-- Round 836 — READ-ONLY. Labels whose Hợp Tác tag is green ("done") but whose Hợp Đồng ticket is NOT COMPLETE (e.g. it was REFUND), 
-- and labels signed ("contract_signed") only because of such a tag. Nothing is changed. Opening Labels page re-syncs tags (Round 702); contract_signed is NOT reset by that.
with tags as (
  select l.id as label_id, l.label_name, l.contract_signed, e.key as tag,
         e.value->>'ticketId' as ticket_id,
         coalesce((e.value->>'done')::boolean, false) as done,
         coalesce((e.value->>'simulated')::boolean, false) as simulated
  from public.labels l, jsonb_each(coalesce(l.hop_tac_status, '{}'::jsonb)) e
), j as (
  select t.*, k.status as ticket_status
  from tags t left join public.tickets k on k.id::text = t.ticket_id
)
select label_name, contract_signed, tag, done, simulated, ticket_id, ticket_status,
       case when done and ticket_id is not null and coalesce(ticket_status,'') <> 'COMPLETE' and not simulated then 'GREEN BUT TICKET NOT COMPLETE' end as problem,
       (select count(*) from j j2 where j2.label_id = j.label_id and j2.done and (j2.ticket_id is null or j2.ticket_status = 'COMPLETE' or j2.simulated)) as truly_done_tags
from j
where done and ticket_id is not null and coalesce(ticket_status,'') <> 'COMPLETE' and not simulated
order by label_name, tag;
