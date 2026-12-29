alter table entry add column topic_tag varchar(16) not null default 'ASK';
alter table entry add column resolved boolean not null default false;
create index entry_topic_tag on entry(kind,topic_tag,id);
