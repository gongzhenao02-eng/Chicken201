package campus;

import java.nio.file.*;
import java.util.*;
import java.util.zip.GZIPInputStream;
import com.fasterxml.jackson.databind.*;

/** Same play inputs in both server versions. Fixed roles for a reproducible six-person fixture. */
public class OrbitFilm {
 public static void main(String[] args) throws Exception{
    Path dir=Path.of(args[0]);
    var json=new ObjectMapper();
    var pack=json.readTree(new GZIPInputStream(Files.newInputStream(dir.resolve("orbit.gz"))));
    var m=new ArcadeMatch("000000123456",pack,0,0,"private");
    for(int i=1;i<=6;i++)m.join(i,"DKU "+i).ready=true;
    m.start();
    for(var p:m.people.values())p.bad=p.id==6;
    var me=m.people.get(1L);
    List<Object> frames=new ArrayList<>();List<String> actions=new ArrayList<>();
    for(int i=0;i<292;i++){
        int x=i>=115&&i<160?1:0,z=i>=12&&i<68?-1:i>=175&&i<220?1:0;
        m.input(me,json.valueToTree(Map.of("op","input","x",x,"z",z)));
        boolean use=i==68||i==82||i==96||i==110||i==221||i==249;
        if(use)m.input(me,json.valueToTree(Map.of("op","use")));
        actions.add(i+" "+x+" "+z+" "+use);
        m.tick();
        frames.add(json.valueToTree(m.view(me)));
    }
    json.writeValue(dir.resolve("trace.json").toFile(),frames);
    Files.write(dir.resolve("controls.txt"),actions);
    System.out.println("Final station "+m.orbit.nearby(me)+" completed "+m.orbit.done);
 }
}
