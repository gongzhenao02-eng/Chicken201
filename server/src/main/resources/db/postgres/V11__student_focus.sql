-- Only explicit preferences are synchronized. Derived messages and private
-- calendar entries keep the existing access controls of their source tables.
create table student_focus (
    account_id bigint primary key references account(id) on delete cascade,
    revision bigint not null,
    preferences varchar(8000) not null
);
