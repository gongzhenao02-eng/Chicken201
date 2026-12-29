package campus;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.sql.*;
import java.time.*;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.MessageDigest;
import java.util.*;
import org.flywaydb.core.Flyway;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Offline transfer for isolated V9 and V12 copies. Only the explicitly enumerated domain tables are eligible. */
public class Transfer {
    static final ObjectMapper json=new ObjectMapper();
    static final String[] legacyTables=("account official channel member shelf room campus_event entry event_correction binding "+
        "read_cursor engagement event_save blocked report audit revision npc_grant notice_read entry_image legacy_archive "+
        "submitted event_change bulletin notice_ack bookmark subscription alert mention message_read guide_answer "+
        "resource_feedback entrance_review event_host player_binding player_item player_batch enrolment private_plan "+
        "personal_alarm club_desk club_request club_picture event_art").split(" ");
    static void require(boolean ok,String why){if(!ok)throw new IllegalStateException(why);}
    static long count(Connection c,String sql)throws Exception{
        try(var st=c.createStatement();var rs=st.executeQuery(sql)){rs.next();return rs.getLong(1);}
    }
    enum Format {
        V9(9,"pond-v9-1"), V12(12,"pond-v12-1","meet_ready","meet_message","meet_bookmark","student_focus");
        final int version;
        final String tag;
        final List<String> tables;
        Format(int version,String tag,String... extra){
            this.version=version;this.tag=tag;
            var names=new ArrayList<>(List.of(legacyTables));
            names.addAll(List.of(extra));tables=List.copyOf(names);
        }
        static Format of(JsonNode doc){
            for(var fmt:values())if(fmt.tag.equals(doc.path("format").asText())){
                require(doc.size()==fmt.tables.size()+1&&fmt.tables.stream().allMatch(doc::has),"table list");
                return fmt;
            }
            throw new IllegalStateException("unsupported backup format");
        }
    }
    static Format check(Connection c)throws Exception{
        int last=0;
        try(var st=c.createStatement();var r=st.executeQuery(
                "select version,success from flyway_schema_history where version is not null order by installed_rank")){
            while(r.next()){
                last++;
                require(r.getBoolean(2)&&Integer.toString(last).equals(r.getString(1)),"incomplete migration history");
            }
        }
        require(count(c,"select count(*) from entrance_review_lock where id=1")==1,"review lock missing");
        for(var fmt:Format.values())if(fmt.version==last)return fmt;
        throw new IllegalStateException("expected clean V9 or V12");
    }
    static String kind(ResultSetMetaData m,int i)throws SQLException{
        if(m.getColumnTypeName(i).equalsIgnoreCase("uuid"))return "uuid";
        if(m.getColumnTypeName(i).equalsIgnoreCase("timestamptz"))return "time";
        return switch(m.getColumnType(i)){
            case Types.TIMESTAMP_WITH_TIMEZONE->"time";
            case Types.BINARY,Types.VARBINARY,Types.BLOB,Types.LONGVARBINARY->"binary";
            case Types.INTEGER,Types.BIGINT,Types.SMALLINT->"integer";
            case Types.BOOLEAN,Types.BIT->"bool";
            case Types.CHAR,Types.VARCHAR,Types.CLOB,Types.LONGVARCHAR->"text";
            default->throw new SQLException("unsupported type "+m.getColumnTypeName(i));
        };
    }
    static ObjectNode scan(Connection c)throws Exception{
        Format fmt=check(c);
        var out=json.createObjectNode().put("format",fmt.tag);
        for(String t:fmt.tables){
            var block=out.putObject(t);
            var cols=block.putObject("columns");
            List<ArrayNode> rows=new ArrayList<>();
            try(var st=c.createStatement();var r=st.executeQuery("select * from "+t)){
                var m=r.getMetaData();
                for(int i=1;i<=m.getColumnCount();i++)cols.put(m.getColumnName(i),kind(m,i));
                while(r.next()){
                    var a=json.createArrayNode();
                    for(int i=1;i<=m.getColumnCount();i++){
                        if(r.getObject(i)==null){a.addNull();continue;}
                        String value=switch(kind(m,i)){
                            case "time"->r.getObject(i,OffsetDateTime.class).toInstant().toString();
                            case "binary"->Base64.getEncoder().encodeToString(r.getBytes(i));
                            case "bool"->Boolean.toString(r.getBoolean(i));
                            default->r.getString(i);
                        };
                        if(m.getColumnName(i).equals("password_hash"))
                            require(value.matches("\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}"),"non-hashed credential rejected");
                        a.add(value);
                    }
                    rows.add(a);
                }
            }
            rows.sort(Comparator.comparing(ArrayNode::toString));
            block.putArray("rows").addAll(rows);
        }
        return out;
    }
    static String digest(byte[] b)throws Exception{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b));}
    static void dump(Connection c,Path f)throws Exception{
        c.setReadOnly(true);c.setTransactionIsolation(Connection.TRANSACTION_REPEATABLE_READ);c.setAutoCommit(false);
        var bytes=json.writeValueAsBytes(scan(c));c.rollback();
        var attr=PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------"));
        Path sha=Path.of(f+".sha256");
        require(!Files.exists(f)&&!Files.exists(sha),"output exists");
        Files.write(Files.createFile(f,attr),bytes);
        Files.writeString(Files.createFile(sha,attr),digest(bytes));
        System.out.println("backup bytes "+bytes.length+" sha256 "+digest(bytes));
    }
    static JsonNode read(Path f)throws Exception{
        byte[] b=Files.readAllBytes(f);
        require(digest(b).equals(Files.readString(Path.of(f+".sha256")).strip()),"backup checksum");
        JsonNode root=json.readTree(b);
        Format.of(root);
        return root;
    }
    static Object value(String kind,JsonNode n){
        if(n.isNull())return null;
        String v=n.asText();
        return switch(kind){
            case "time"->OffsetDateTime.parse(v);
            case "binary"->Base64.getDecoder().decode(v);
            case "uuid"->UUID.fromString(v);
            case "integer"->Long.valueOf(v);
            case "bool"->Boolean.valueOf(v);
            default->v;
        };
    }
    static List<String> names(JsonNode schema){
        List<String> result=new ArrayList<>();schema.fieldNames().forEachRemaining(result::add);return result;
    }
    static void restore(Connection c,JsonNode doc,boolean fail)throws Exception{
        c.setAutoCommit(false);
        try{
            var empty=scan(c);
            Format fmt=Format.of(doc);
            require(fmt==Format.of(empty),"wrong target version");
            var tables=fmt.tables;
            for(String t:tables){
                require(empty.get(t).get("rows").isEmpty(),"nonempty destination");
                require(empty.get(t).get("columns").toString().equals(doc.path(t).path("columns").toString()),"columns "+t);
            }
            var deferred=new ArrayList<Object[]>();
            for(String t:tables){
                var cols=empty.get(t).get("columns");
                var fields=names(cols);
                String sql="insert into "+t+"("+String.join(",",fields)+") values ("+String.join(",",Collections.nCopies(fields.size(),"?"))+")";
                try(var ps=c.prepareStatement(sql)){
                    for(var row:doc.get(t).get("rows")){
                        require(row.size()==fields.size(),"row length");
                        for(int k=0;k<fields.size();k++){
                            String name=fields.get(k);
                            Object v=value(cols.get(name).asText(),row.get(k));
                            if(t.equals("entry")&&v!=null&&List.of("parent_id","root_id","accepted_id").contains(name)){
                                deferred.add(new Object[]{name,v,row.get(fields.indexOf("id")).asLong()});v=null;
                            }
                            ps.setObject(k+1,v);
                        }
                        ps.executeUpdate();
                    }
                }
                if(fail&&t.equals("legacy_archive"))throw new SQLException("injected");
            }
            for(var r:deferred)try(var ps=c.prepareStatement("update entry set "+r[0]+"=? where id=?")){
                ps.setObject(1,r[1]);ps.setObject(2,r[2]);ps.executeUpdate();
            }
            var actual=scan(c);
            for(String t:tables){
                require(actual.get(t).equals(doc.get(t)),"content mismatch "+t);
                System.out.println(t+" rows="+actual.get(t).get("rows").size()+" digest="+digest(json.writeValueAsBytes(actual.get(t))).substring(0,16));
            }
            // H2 identity DDL commits implicitly. Reseed before publishing this isolated copy.
            try(var st=c.createStatement()){
                String identities="account channel shelf room campus_event entry report audit entrance_review private_plan club_request club_picture";
                if(fmt==Format.V12)identities+=" meet_message";
                for(String t:identities.split(" ")){
                    var k=t.equals("entrance_review")?"seq":"id";
                    long next=count(c,"select coalesce(max("+k+"),0)+1 from "+t);
                    st.execute("alter table "+t+" alter column "+k+" restart with "+next);
                }
                long next=Math.max(count(c,"select coalesce(max(ticket),0) from enrolment"),count(c,"select coalesce(max(rev),0) from personal_alarm"))+1;
                st.execute("alter sequence queue_order restart with "+next);
            }
            c.commit();
        }catch(Exception ex){c.rollback();throw ex;}
    }
    static String env(String k){return System.getenv().getOrDefault(k,"");}
    static String pg(){
        String url=env("DKU_PG_URL");
        require(url.matches("jdbc:postgresql://(127[.]0[.]0[.]1|localhost):[0-9]+/pond_test[0-9_]*")&&
            !env("DKU_PG_PASSWORD").isBlank()&&!env("DKU_PG_USER").isBlank(),"local isolated PostgreSQL only");
        return url;
    }
    static void migrate(String url,String user,String pass,Format fmt){
        var f=Flyway.configure().dataSource(url,user,pass).target(Integer.toString(fmt.version)).locations("classpath:db/"+(url.startsWith("jdbc:h2:")?"migration":"postgres")).load();
        f.migrate();require(f.migrate().migrationsExecuted==0,"not repeatable");
    }
    static String h2(Path p){require(!p.toString().contains(";"),"path");return "jdbc:h2:file:"+p.toAbsolutePath()+";DATABASE_TO_LOWER=TRUE";}
    public static void main(String[] args)throws Exception{
        var f=Path.of(args[1]);
        if(args[0].equals("export")){
            try(var c=DriverManager.getConnection(h2(Path.of(args[2]))+";IFEXISTS=TRUE;ACCESS_MODE_DATA=r","campus",env("DKU_DB_PASSWORD"))){dump(c,f);}
            return;
        }
        if(args[0].equals("drill")||args[0].equals("drill9")){
            Format fmt=args[0].equals("drill9")?Format.V9:Format.V12;
            var source=h2(Path.of(args[2]));
            require(!Files.exists(Path.of(args[2]+".mv.db")),"fresh fixture only");
            migrate(source,"campus","",fmt);
            try(var c=DriverManager.getConnection(source,"campus","");var st=c.createStatement()){
                var hash=new BCryptPasswordEncoder().encode(UUID.randomUUID().toString());
                st.execute("insert into account(id,username,nickname,password_hash,role,avatar) values(83,'sample','样本','"+hash+"','ADMIN',X'007FFF')");
                st.execute("insert into legacy_archive(account_id,source,kind,legacy_id,title,payload) values(83,'desktop','POST',random_uuid(),'private','仅自己可见')");
                st.execute("insert into campus_event(creator_id,title,starts_at,place,gate,organizer,participation) values(83,'test',TIMESTAMP WITH TIME ZONE '2026-12-15 12:00:00+08:00','A','A','A','A')");
                st.execute("insert into enrolment values(1,83,'IN',102,1)");
                if(fmt==Format.V12){
                    st.execute("insert into channel(id,name,owner_id,public_read) values(1,'club',83,true)");
                    st.execute("insert into member(channel_id,account_id) values(1,83)");
                    st.execute("update campus_event set meet_stop='desk',meet_resource='resource:wls-writing',meet_until=starts_at,"+
                        "place_id='place:academic-building',gate_id='door:academic-building-west-fo8vj0',channel_id=1,"+
                        "mode_name='LIMITED',capacity=12,ends_at=TIMESTAMP WITH TIME ZONE '2026-12-15 13:00:00+08:00'");
                    st.execute("insert into meet_ready values(1,83,1)");
                    st.execute("insert into meet_message(id,event_id,author_id,body) values(95,1,83,'test')");
                    st.execute("insert into meet_bookmark values(83,'resource:wls-writing')");
                    st.execute("insert into student_focus values(83,2,'{}')");
                    st.execute("insert into shelf(id,channel_id,name) values(1,1,'test')");
                    st.execute("insert into room(id,shelf_id,name,kind,public_read,owner_only) values(1,1,'group','TOPIC',true,false)");
                    st.execute("insert into entry(room_id,author_id,client_id,body,kind,topic_tag,resolved) values(1,83,random_uuid(),'sample','POST','ASK',true)");
                }
            }
            main(new String[]{"export",args[1],args[2]});
            args=new String[]{"test",args[1],args[2]+"_restore"};
        }
        var doc=read(f);
        boolean pg=args[0].equals("postgres")||args[0].equals("pgtest");
        boolean drill=args[0].equals("test")||args[0].equals("pgtest");
        require(pg||drill||args[0].equals("restore"),"command");
        if(!pg)require(!Files.exists(Path.of(args[2]+".mv.db")),"fresh target required");
        String url=pg?pg():h2(Path.of(args[2])),user=pg?env("DKU_PG_USER"):"campus",pass=pg?env("DKU_PG_PASSWORD"):env("DKU_DB_PASSWORD");
        // Restore the exact archive schema. A later application start may
        // advance V9 normally. Never reinterpret a partial V12 as an old dump.
        Format fmt=Format.of(doc);
        // Flyway must not update a previous test database before we reject it.
        if(pg)try(var c=DriverManager.getConnection(url,user,pass)){
            require(count(c,"select count(*) from pg_catalog.pg_class t join pg_catalog.pg_namespace n on t.relnamespace=n.oid "+
                "where n.nspname=current_schema()")==0,"fresh PostgreSQL schema required");
        }
        migrate(url,user,pass,fmt);
        long start=System.nanoTime();
        try(var c=DriverManager.getConnection(url,user,pass)){
            if(drill){
                try{restore(c,doc,true);throw new AssertionError();}
                catch(SQLException e){if(!"injected".equals(e.getMessage()))throw e;}
                require(count(c,"select count(*) from account")==0,"rollback failed");
                System.out.println("PASS injected interruption rolled back");
            }
            restore(c,doc,false);
            System.out.println("PASS restored and verified in "+(System.nanoTime()-start)/1000000+" ms");
            if(drill){
                try{restore(c,doc,false);throw new AssertionError();}
                catch(IllegalStateException ex){require("nonempty destination".equals(ex.getMessage()),"wrong rejection");}
                c.createStatement().execute("insert into account(username,nickname,password_hash) select 'next','next',password_hash from account where id=83");
                require(count(c,"select max(id) from account")==84,"identity");
                if(fmt==Format.V12){
                    try(var st=c.createStatement()){
                        st.execute("insert into meet_message(event_id,author_id,body) values(1,83,'next')");
                    }
                    require(count(c,"select max(id) from meet_message")==96,"meeting identity");
                    require(count(c,"select count(*) from entry where resolved and topic_tag='ASK'")==1,"topic restoration");
                }
                require(count(c,pg?"select nextval('queue_order')":"select next value for queue_order")==103,"ticket");
                c.commit();
                System.out.println("PASS collision refusal, fresh id 84, queue 103; post-cutover write needs reconciliation");
            }
        }
    }
}
