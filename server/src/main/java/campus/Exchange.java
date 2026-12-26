package campus;

import static campus.Store.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** One bounded read per visible exchange view. Never accept a client-supplied
 * account, cursor, revision or list of known replies as proof of visibility. */
@RestController
@RequestMapping("/api/exchange")
class Exchange {
    private final Store store;
    private final NamedParameterJdbcTemplate db;
    private final ObjectMapper json;
    private static final int POSTS = 40, REPLIES = 50;

    Exchange(Store store, ObjectMapper json) {
        this.store = store;
        this.db = new NamedParameterJdbcTemplate(store.db);
        this.json = json;
    }

    private static final String ROOM = """
        select r.id, r.name, r.owner_only, r.public_read, c.id as channel_id,
          c.name as channel_name, c.public_read as channel_public,
          (c.owner_id=:uid or :dev) as govern,
          (m.account_id is not null and not m.removed) as joined,
          coalesce(m.muted_until>current_timestamp,false) as muted,
          coalesce(m.removed,false) as removed
        from room r join shelf g on g.id=r.shelf_id join channel c on c.id=g.channel_id
        left join member m on m.channel_id=c.id and m.account_id=:uid
        where not c.archived and not r.archived and r.kind='TOPIC'
        """ + Journal.VISIBLE;
    private static final String AUTHOR = """
        and not exists (select 1 from blocked b where b.account_id=:uid and b.other_id=e.author_id)
        """;
    private static final String REPLY = """
        from entry e join account a on a.id=e.author_id
        where e.root_id=:root and not e.hidden and not e.withdrawn
        """ + AUTHOR;
    private static final String LAST = """
        (select max(y.id) from entry y where y.root_id=e.id and not y.hidden and not y.withdrawn
            and not exists(select 1 from blocked b where b.account_id=:uid and b.other_id=y.author_id))
        as latest_reply
        """;

    @GetMapping
    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    ResponseEntity<?> view(Authentication auth, HttpServletRequest request,
                           @RequestParam Map<String,String> filters) throws IOException {
        var user=store.who(auth);
        if (number(filters,"account")!=user.id()) throw error(409,"Session changed");
        var args=new HashMap<String,Object>();
        args.put("uid",user.id());
        args.put("dev",user.dev());
        var response=new LinkedHashMap<String,Object>();
        response.put("account",user.id());
        boolean thread=filters.containsKey("id");
        if (thread) {
            queryThread(filters,args,response);
        } else {
            response.put("rooms",db.queryForList(ROOM+" order by c.name,c.id,g.ordering,r.ordering,r.id",args));
            if (!"compose".equals(filters.get("view"))) queryBoard(user,filters,args,response);
        }

        // Conditional requests are private and bypass the browser cache. A
        // revision includes permissions and visible row metadata. No response
        // body or reply text query is needed for an unchanged thread.
        String revision=revision(response);
        if (revision.equals(request.getHeader("If-None-Match")))
            return ResponseEntity.status(304).cacheControl(CacheControl.noStore()).eTag(revision).build();
        if (thread) attachText(response,request.getHeader("X-DKU-Replies"));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).eTag(revision).body(response);
    }

    private void queryBoard(Person user, Map<String,String> filters, Map<String,Object> args,
                            Map<String,Object> result) {
        String sql="""
            select e.id,e.author_id,e.title,e.created_at,substring(e.body,1,260) as excerpt,e.topic_tag,
            e.place_id,(e.resolved or e.accepted_id is not null) as resolved,a.nickname,c.name as channel_name,
            (r.public_read and c.public_read) as audience_public,
            """+LAST+"""
            from entry e join account a on a.id=e.author_id join room r on r.id=e.room_id
            join shelf g on g.id=r.shelf_id join channel c on c.id=g.channel_id
            where not r.archived and not c.archived and r.kind='TOPIC'
              and e.kind='QUESTION' and e.root_id is null and not e.hidden and not e.withdrawn
            """+AUTHOR+Journal.VISIBLE;
        String view=filters.getOrDefault("view","open");
        if ("mine".equals(view)||"saved".equals(view)) store.login(user);
        sql+=switch(view) {
            case "mine" -> " and e.author_id=:uid";
            case "saved" -> " and exists (select 1 from engagement v where v.entry_id=e.id and v.account_id=:uid and v.saved)";
            case "solved" -> " and (e.resolved or e.accepted_id is not null)";
            case "open" -> " and not e.locked and not e.resolved and e.accepted_id is null";
            default -> throw error(400,"Unknown view");
        };
        if (filters.containsKey("before")) {
            args.put("before",number(filters,"before"));
            sql+=" and e.id<:before";
        }
        if (filters.containsKey("topic")) {
            String topic=field(filters,"topic",16,true);
            if ("ITEMS".equals(topic)) sql+=" and e.topic_tag in ('LOST','FOUND')";
            else {
                args.put("topic",topic);
                sql+=" and e.topic_tag=:topic";
            }
        }
        if (filters.containsKey("place")) {
            args.put("place",field(filters,"place",100,true));
            sql+=" and e.place_id=:place";
        }
        if (filters.containsKey("q")) {
            args.put("q",field(filters,"q",100,true));
            sql+=" and position(lower(:q) in lower(concat(e.title,' ',e.body)))>0";
        }
        var rows=db.queryForList(sql+" order by e.id desc limit "+(POSTS+1),args);
        result.put("more",rows.size()>POSTS);
        result.put("posts",rows.subList(0,Math.min(POSTS,rows.size())));
    }

    private void queryThread(Map<String,String> f, Map<String,Object> args, Map<String,Object> result) {
        long root=number(f,"id");
        args.put("root",root);
        var rooms=db.queryForList(ROOM+" and r.id=(select e.room_id from entry e where e.id=:root)",args);
        if (rooms.isEmpty()) throw error(404,"Unavailable");
        result.put("room",rooms.get(0));
        args.put("room",rooms.get(0).get("id"));
        var roots=db.queryForList("""
            select e.id,e.author_id,e.title,e.created_at,e.edit_count,e.topic_tag,e.place_id,
              case when exists(select 1 from entry y where y.id=e.accepted_id and y.root_id=e.id
                and not y.hidden and not y.withdrawn
                and not exists(select 1 from blocked b where b.account_id=:uid and b.other_id=y.author_id))
                then e.accepted_id else null end as accepted_id,
              (e.accepted_id is not null) as has_accepted,
              (e.resolved or e.accepted_id is not null) as resolved,e.locked,a.nickname,e.body,
              (select count(*) from engagement v where v.entry_id=e.id and v.liked) as likes,
              v.liked as my_like,v.saved as my_save,
              (select min(y.id) from entry y where y.root_id=e.id and not y.hidden and not y.withdrawn
                 and not exists(select 1 from blocked b where b.account_id=:uid and b.other_id=y.author_id)) as first_reply,
            """+LAST+"""
            from entry e join account a on a.id=e.author_id
            left join engagement v on v.entry_id=e.id and v.account_id=:uid
            where e.id=:root and e.room_id=:room and e.kind='QUESTION' and e.root_id is null
            and not e.withdrawn and not e.hidden
            """+AUTHOR,args);
        if (roots.isEmpty()) throw error(404,"Unavailable");
        var item=roots.get(0);
        result.put("thread",item);
        boolean reverse=f.containsKey("before")||"1".equals(f.get("tail"));
        String sql="select e.id,e.author_id,e.created_at,e.edit_count,a.nickname "+REPLY;
        if (f.containsKey("before")||f.containsKey("after")||f.containsKey("reply")) {
            String key=f.containsKey("before")?"before":f.containsKey("after")?"after":"reply";
            args.put("cursor",number(f,key));
            sql+=" and e.id"+("before".equals(key)?"<":"after".equals(key)?">":">=")+":cursor";
        }
        var replies=db.queryForList(sql+" order by e.id "+(reverse?"desc":"asc")+" limit "+REPLIES,args);
        if (reverse) Collections.reverse(replies);
        result.put("replies",replies);
    }

    @SuppressWarnings("unchecked")
    private void attachText(Map<String,Object> payload,String known) {
        var cached=new HashSet<String>();
        if (known!=null && known.length()<=2048) Collections.addAll(cached,known.split(","));
        var rows=(List<Map<String,Object>>)payload.get("replies");
        var needed=new ArrayList<Long>();
        for (var row:rows) {
            long id=id(row,"id");
            if (!cached.contains(id+"."+row.get("edit_count"))) needed.add(id);
        }
        if (needed.isEmpty()) return;
        // Only IDs selected above from this viewer's visible page are read.
        // A changed row may be the sole new text in a page of 50 replies.
        var text=new HashMap<Long,Object>();
        for (var data:db.queryForList("select id,body from entry where id in (:ids)",Map.of("ids",needed)))
            text.put(id(data,"id"),data.get("body"));
        for (var row:rows) {
            long key=id(row,"id");
            if(text.containsKey(key)) row.put("body",text.get(key));
        }
    }

    private String revision(Object value) throws IOException {
        try {
            byte[] bytes=json.writeValueAsBytes(value);
            return "\""+HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes))+"\"";
        } catch (NoSuchAlgorithmException impossible) { throw new IllegalStateException(impossible); }
    }
}
