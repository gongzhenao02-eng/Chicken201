package campus;

import static campus.Store.*;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** A student event adds a stop, one protected thread and one clock to an existing event.
 * Meeting invites never confer channel membership, registration, or physical room rights. */
@RestController
@ConditionalOnWebApplication
@RequestMapping("/api/meet")
class Meet {
    final Store s;
    final Pond pond;
    final Landmarks catalog;
    Meet(Store s,Pond pond,Landmarks catalog){this.s=s;this.pond=pond;this.catalog=catalog;}
    static final Set<String> STOPS=Set.of("atrium","wls","room","desk");
    static final Set<String> RESOURCES=Set.of("resource:wls-writing","resource:wls-language","resource:wls-materials");
    static String resource(Map<String,Object> b){
        String key=field(b,"meet_resource",64,true);
        if(!RESOURCES.contains(key))throw error(400,"请选择 WLS 目录资料");
        return key;
    }
    static void configure(Store s,long eid,Map<String,Object> b,Map<String,Object> old,Landmarks.Location loc){
        boolean existing=old!=null&&old.get("meet_stop")!=null;
        if(!b.containsKey("meet_stop")&&!existing)return;
        String stop=field(b.containsKey("meet_stop")?b:old,"meet_stop",16,true);
        if(!STOPS.contains(stop)||!"place:academic-building".equals(loc.placeId())||
            !Set.of("door:academic-building-west-fo8vj0","door:academic-building-east-fnyrvj").contains(Objects.toString(loc.gateId(),"")))
            throw error(400,"请选择学术楼集合点和有效校门");
        var row=s.one("select mode_name,channel_id,ends_at from campus_event where id=?",eid);
        if(row.get("channel_id")==null||!"LIMITED".equals(row.get("mode_name"))||row.get("ends_at")==null)
            throw error(400,"请设置活动频道、名额和结束时间");
        String key=resource(b.containsKey("meet_resource")?b:existing?old:Map.of());
        s.db.update("update campus_event set meet_stop=?,meet_resource=?,meet_until=null where id=?",stop,key,eid);
        s.db.update("delete from meet_ready where event_id=?",eid);
    }
    private static final String ELIGIBLE="""
        from campus_event e join member m on m.channel_id=e.channel_id and m.account_id=?
        join channel c on c.id=e.channel_id
        where e.id=? and e.meet_stop is not null and not e.cancelled and not c.archived
          and not m.removed and (m.muted_until is null or m.muted_until<=current_timestamp)
          and (m.account_id=e.creator_id or exists(select 1 from enrolment n where n.account_id=m.account_id and n.event_id=e.id and n.state='IN'))
          and not exists(select 1 from blocked b where
              (b.account_id=m.account_id and b.other_id=e.creator_id) or (b.account_id=e.creator_id and b.other_id=m.account_id))
        """;
    static long eligibleChannel(Store s,long uid,long eid){
        var channels=s.db.queryForList("select e.channel_id "+ELIGIBLE+" and e.ends_at>current_timestamp",Long.class,uid,eid);
        if(channels.isEmpty())throw error(403,"仅已报名并有发言权限的频道成员可参加");
        return channels.get(0);
    }
    @GetMapping
    Map<String,Object> list(Authentication auth,@RequestParam(defaultValue="false")boolean mine,
                            @RequestParam(defaultValue="0")int offset){
        var p=s.who(auth);
        if(mine)s.login(p);
        if(offset<0)throw error(400,"请检查页码");
        String where=mine?"(e.creator_id=? or v.event_id is not null or n.state in ('IN','WAIT','CANCELLED'))":"not e.cancelled and e.ends_at>current_timestamp and ?>=0";
        var rows=s.db.queryForList("""
          select e.id,e.title,e.starts_at,e.ends_at,e.organizer,e.meet_stop,e.meet_resource,e.revision,e.cancelled,
          n.state,n.confirmed_revision,v.event_id is not null as saved from campus_event e
          join channel c on c.id=e.channel_id and not c.archived
          left join event_save v on v.event_id=e.id and v.account_id=?
          left join enrolment n on n.event_id=e.id and n.account_id=?
          where e.meet_stop is not null and
          """+Registration.visible(p)+" and "+where+" order by e.starts_at "+(mine?"desc":"asc")+", e.id limit 50 offset ?",
          p.id(),p.id(),p.id(),offset);
        return Map.of("events",rows,"bookmarks",s.db.queryForList("select resource_id from meet_bookmark where account_id=?",String.class,p.id()));
    }
    @PutMapping("/bookmark")
    @Transactional
    void bookmark(Authentication auth,@RequestBody Map<String,Object>b){
        var p=s.who(auth);s.login(p);
        String key=resource(b);
        if(Boolean.TRUE.equals(b.get("saved")))s.db.update("merge into meet_bookmark(account_id,resource_id) key(account_id,resource_id) values(?,?)",p.id(),key);
        else s.db.update("delete from meet_bookmark where account_id=? and resource_id=?",p.id(),key);
    }
    List<Long> ready(long eid){
        return s.db.queryForList("""
          select r.account_id from meet_ready r join campus_event e on r.event_id=e.id and e.revision=r.revision
          join member m on m.account_id=r.account_id and e.channel_id=m.channel_id
          where e.id=? and not m.removed and (m.muted_until is null or m.muted_until<=current_timestamp)
          and (m.account_id=e.creator_id or exists(select 1 from enrolment n where n.account_id=m.account_id and n.event_id=e.id and n.state='IN'))
          and not exists(select 1 from blocked b where
              (b.account_id=m.account_id and b.other_id=e.creator_id) or (b.account_id=e.creator_id and b.other_id=m.account_id))
          """,Long.class,eid);
    }
    @GetMapping("/{eid}")
    Map<String,Object> detail(Authentication auth,@PathVariable long eid){
        var p=s.who(auth);
        var row=s.one("""
            select e.id,e.title,e.starts_at,e.ends_at,e.cancelled,e.revision,e.creator_id,e.meet_stop,e.meet_resource,e.meet_until,e.channel_id,
            (select max(n.confirmed_revision) from enrolment n where n.event_id=e.id and n.account_id=?) as confirmed
            from campus_event e where e.id=? and e.meet_stop is not null and
            """+Registration.visible(p),p.id(),eid);
        boolean access=p.id()!=0&&s.db.queryForObject("select count(*) "+ELIGIBLE,Integer.class,p.id(),eid)==1;
        boolean live=access&&!Registration.ended(row);
        String stop=row.get("meet_stop").toString();
        row.put("now",Landmarks.now());row.put("stop",stop);row.put("owner",p.id()==id(row,"creator_id"));
        row.put("eligible",live);row.put("thread",access);
        row.put("arrived",live&&pond.at(p.id(),eid,stop));
        Object until=row.remove("meet_until");
        if(access){
            var ready=ready(eid);
            row.put("readyCount",ready.size());row.put("ready",ready.contains(p.id()));
            row.put("until",live?until:null);
            row.put("messages",s.db.queryForList("""
                select t.id,t.created_at,a.nickname,t.resource_id,t.body from meet_message t join account a on a.id=t.author_id
                where t.event_id=? and not exists(select 1 from blocked b where
                 (b.account_id=t.author_id and b.other_id=?) or (b.account_id=? and b.other_id=t.author_id))
                order by t.id desc limit 100
                """,eid,p.id(),p.id()));
        }
        return row;
    }
    @PostMapping("/{eid}")
    @Transactional
    void act(Authentication auth,@PathVariable long eid,@RequestBody Map<String,Object>b){
        var p=s.who(auth);s.login(p);
        String action=field(b,"action",12,true),op="meet:"+eid+":"+action;
        field(b,"clientId",36,true);
        boolean replay=catalog.previous(p,b,op)!=null;
        var e=s.one("select e.* from campus_event e where e.id=? and "+Registration.visible(p)+" for update",eid);
        if(s.db.queryForObject("select count(*) "+ELIGIBLE,Integer.class,p.id(),eid)!=1)throw error(403,"请检查报名与频道权限");
        if(replay)return;
        if(number(b,"revision")!=id(e,"revision")||(!action.equals("post")&&Registration.ended(e)))throw error(409,"请刷新活动");
        boolean owner=p.id()==id(e,"creator_id");
        switch(action){
            case "ready" -> {
                if(Boolean.TRUE.equals(b.get("ready")))
                    s.db.update("merge into meet_ready(event_id,account_id,revision) key(event_id,account_id) values(?,?,?)",eid,p.id(),e.get("revision"));
                else s.db.update("delete from meet_ready where event_id=? and account_id=?",eid,p.id());
            }
            case "start" -> {
                if(!owner)throw error(403,"仅活动组织者可开始讨论");
                var ready=ready(eid);
                long seconds=number(b,"seconds");
                var now=Landmarks.now();
                if(seconds<30||seconds>3600||!ready.contains(p.id())||ready.size()<2||
                    e.get("meet_until") instanceof OffsetDateTime end&&end.isAfter(now))throw error(409,"需两人准备，或已有进行中的讨论");
                var until=now.plusSeconds(seconds);
                var close=(OffsetDateTime)e.get("ends_at");
                s.db.update("update campus_event set meet_until=? where id=?",until.isAfter(close)?close:until,eid);
                s.db.update("delete from meet_ready where event_id=?",eid);
            }
            case "share","post" -> {
                if(action.equals("share")&&!owner)throw error(403,"仅活动组织者可分享资料");
                s.insert("insert into meet_message(event_id,author_id,body,resource_id) values(?,?,?,?)",
                    eid,p.id(),field(b,"body",800,action.equals("post")),action.equals("share")?resource(b):null);
            }
            default -> throw error(400,"操作不存在");
        }
        catalog.remember(p,b,op,eid);
    }
}
