package campus;

import static campus.Store.*;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** A single permission-aware read for the daily brief. No public copy of private posts. */
@RestController
@RequestMapping("/api/student")
class StudentDesk {
    private final Store store;
    private final Bulletins bulletins;
    private final Journal journal;
    private final ObjectMapper mapper;
    StudentDesk(Store store, Bulletins bulletins, Journal journal, ObjectMapper mapper) {
        this.store = store;
        this.bulletins = bulletins;
        this.journal = journal;
        this.mapper = mapper;
    }

    record Focus(List<String> topics, List<String> words, boolean clubs, boolean digest) {}
    record Saved(long account, long revision, Focus preferences) {}
    private static final Set<String> TOPICS = Set.of("academic","career","research","clubs","sport","life","arts","community");
    private static final Focus EMPTY = new Focus(List.of(),List.of(),true,true);

    private Saved current(long uid) {
        if (uid == 0) return new Saved(0,0,EMPTY);
        var rows = store.db.queryForList("select revision,preferences from student_focus where account_id=?",uid);
        if (rows.isEmpty()) return new Saved(uid,0,EMPTY);
        var row = rows.get(0);
        try {
            return new Saved(uid,id(row,"revision"),mapper.readValue((String) row.get("preferences"),Focus.class));
        } catch (JsonProcessingException malformed) {
            throw error(500,"Unable to read saved preferences");
        }
    }
    private static <T> ResponseEntity<T> privateResponse(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    @GetMapping("/brief")
    @Transactional(readOnly=true)
    ResponseEntity<?> brief(Authentication auth) {
        long uid = store.who(auth).id();
        var replies = uid == 0 ? List.of() : journal.discussions(auth,Map.of("filter","replies","unread","1"));
        var questions = journal.discussions(auth,Map.of("filter","open"));
        return privateResponse(Map.of(
            "focus",current(uid),
            "notices",bulletins.list(auth,Map.of()),
            "replies",replies,
            "questions",questions,
            "generatedAt",Landmarks.now()));
    }

    private static List<String> values(List<?> rows, int limit, boolean topic) {
        if (rows==null || rows.size()>limit) throw error(400,"Check preference limits");
        var result = new ArrayList<String>();
        var unique = new HashSet<String>();
        for (var item : rows) {
            if (!(item instanceof String raw)) throw error(400,"Invalid preference");
            String text=raw.strip();
            if (text.isEmpty() || text.length()>42 || text.codePoints().anyMatch(Character::isISOControl)
                    || (topic && !TOPICS.contains(text))) throw error(400,"Invalid preference");
            if (unique.add(text.toLowerCase(Locale.ROOT))) result.add(text);
        }
        return List.copyOf(result);
    }

    @PutMapping("/focus")
    @Transactional
    ResponseEntity<Saved> change(Authentication auth, @RequestBody Map<String,Object> body)
            throws JsonProcessingException {
        var person=store.who(auth);
        store.login(person);
        long uid=person.id();
        if (number(body,"account")!=uid) throw error(409,"Session changed");
        long revision=number(body,"revision");
        if (!(body.get("topics") instanceof List<?> topics) || !(body.get("words") instanceof List<?> words)
                || !(body.get("clubs") instanceof Boolean clubs) || !(body.get("digest") instanceof Boolean digest))
            throw error(400,"Invalid preferences");
        var focus=new Focus(values(topics,8,true),values(words,12,false),clubs,digest);
        String payload=mapper.writeValueAsString(focus);
        // The parent account also exists during the very first insert.
        store.one("select id from account where id=? for update",uid);
        if (current(uid).revision()!=revision) throw error(409,"Preferences changed on another device");
        if (revision==0) store.db.update(
            "insert into student_focus(account_id,revision,preferences) values(?,1,?)",uid,payload);
        else store.db.update(
            "update student_focus set revision=revision+1,preferences=? where account_id=?",payload,uid);
        return privateResponse(new Saved(uid,revision+1,focus));
    }
}
