package campus;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.ArrayNode;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import static java.lang.Math.*;

/** In-process counterpart to ab/floor.mjs. Local X,Y metres map to 512 + X*s, 512 - Y*s.
 * Each stair strip is distinct from the two storeys it connects. */
final class Academic {
    static final String SCENE="academic-building";
    record Point(double x,double y,double z,int k){}
    static final double R=.231, NONE=Double.NaN;
    private final JsonNode g;
    private final double X,Y,A,B,H,K,base,y1,y2,start,rear,w;
    private final double[] levels;
    private final double[][][] stairs,areas;
    private final List<Map<Integer,List<double[]>>> index=new ArrayList<>();
    private static final List<double[]> EMPTY=List.of();
    private final int stepCount;
    final String revision;
    final List<String> doors=new ArrayList<>();
    final Map<String,double[]> stops=new HashMap<>();
    private double read(String key){return g.required(key).asDouble();}
    Academic(ObjectMapper mapper) throws IOException {
        try(var in=getClass().getResourceAsStream("/ab-meet100.json")){g=mapper.readTree(in);}
        revision=g.required("revision").asText();
        X=read("X");Y=read("Y");A=read("A");B=read("B");H=read("H");K=read("K");
        base=read("BASE");y1=read("Y1");y2=read("Y2");start=read("start");rear=read("rear");w=read("W")/2-R-.045;
        levels=new double[]{0,H,K};
        stairs=mapper.convertValue(g.required("stairs"),double[][][].class);
        areas=mapper.convertValue(g.required("areas"),double[][][].class);
        for(var door:g.required("doors"))doors.add(door.asText());
        g.required("stops").properties().forEach(e->stops.put(e.getKey(),mapper.convertValue(e.getValue(),double[].class)));
        var blocks=(ArrayNode)g.required("blocks");
        stepCount=applyWebFloor(mapper,blocks)?g.required("stepCount").asInt():0;
        for(var list:mapper.convertValue(blocks,double[][][].class)){
            var buckets=new HashMap<Integer,List<double[]>>();
            for(var b:list){
                boolean circle=b.length==3;
                double left=circle?b[0]-b[2]:b[0],top=circle?b[1]-b[2]:b[1],
                    right=circle?b[0]+b[2]:b[2],bottom=circle?b[1]+b[2]:b[3];
                for(int u=bin(left-R);u<=bin(right+R);u++)for(int v=bin(top-R);v<=bin(bottom+R);v++)
                    buckets.computeIfAbsent(u+256*v,key->new ArrayList<>()).add(b);
            }
            index.add(buckets);
        }
    }
    // These rows come directly from the Web collision function. The standalone
    // service has no Web module and keeps its original floor and stair profile.
    private boolean applyWebFloor(ObjectMapper mapper,ArrayNode blocks)throws IOException{
        try(var floor=getClass().getResourceAsStream("/static/native/ab/floor.mjs");
            var plan=getClass().getResourceAsStream("/static/native/ab/plan.mjs")){
            if(floor==null&&plan==null)return false;
            try(var in=getClass().getResourceAsStream("/ab-footprints107.json")){
                if(in==null||floor==null||plan==null)throw new IOException("Missing AB floor geometry");
                var patch=mapper.readTree(in);
                var digest=MessageDigest.getInstance("SHA-256");
                digest.update(floor.readAllBytes());
                String hash=HexFormat.of().formatHex(digest.digest(plan.readAllBytes()));
                if(!revision.equals(patch.required("revision").asText())||!hash.equals(patch.required("floorHash").asText()))
                    throw new IOException("Incompatible AB floor geometry");
                var changes=patch.required("changes");
                if(changes.size()!=blocks.size())throw new IOException("Incomplete AB floor geometry");
                for(int k=0;k<blocks.size();k++){
                    var rows=(ArrayNode)blocks.get(k);
                    for(var change:changes.get(k)){
                        int i=change.required(0).asInt();
                        if(i==rows.size())rows.add(change.required(1));
                        else rows.set(i,change.required(1));
                    }
                }
                return true;
            }
        }catch(NoSuchAlgorithmException ex){throw new IOException(ex);}
    }
    JsonNode gate(double dx){return g.get("portal").get(dx<0?"west":"east");}
    private static int bin(double x){return (int)floor(x*.5);}
    // Math.clamp was introduced after the project's Java 17 target.
    private static double clamp(double x,double lo,double hi){
        if(lo>hi)throw new IllegalArgumentException("reversed bounds");
        return min(hi,max(lo,x));
    }
    private static double sq(double x){return x*x;}
    private boolean blocked(double x,double y,int k){
        for(var b:index.get(k).getOrDefault(bin(x)+256*bin(y),EMPTY)){
            if(b.length==3){
                if(sq(x-b[0])+sq(y-b[1])<sq(R+b[2]))return true;
            }else if(sq(x-clamp(x,b[0],b[2]))+sq(y-clamp(y,b[1],b[3]))<R*R)return true;
        }
        return false;
    }
    private double raw(double x,double y,int k){
        if(k>=3){
            if(x<start||x>A||abs(y-(k==3?y1:y2))>=w)return NONE;
            var path=stairs[k-3];
            for(int i=1;i<4;i++){
                var a=path[i-1];var b=path[i];
                if(x>=min(a[0],b[0])-1e-5&&x<=max(a[0],b[0])+1e-5){
                    double f=clamp((x-a[0])/(b[0]-a[0]),0,1), rise=b[1]-a[1];
                    double bias=stepCount==0?0:.5*min(1,min(f*stepCount,(1-f)*stepCount));
                    return a[1]+rise*f+(stepCount==0?0:abs(rise)*bias/stepCount);
                }
            }
            return NONE;
        }
        if(k==1&&y>=14.2&&y<=17.9&&x>=7.12&&x<8.1)return H+.45*(8.1-x)/.98;
        for(var b:areas[k])if(x>=b[0]&&y>=b[1]&&x<=b[2]&&y<=b[3])return levels[k]+b[4];
        if(abs(x)>X||y<Y||y>rear)return NONE;
        boolean lane1=abs(y-y1)<w,lane2=abs(y-y2)<w;
        if(k==0){
            if(x>start-R&&x<A+R&&y>y1-1.117-R&&y<y1+1.117+R&&!(x<=start&&lane1))return NONE;
            if(x>=-2.08&&x<=7.84&&y>2.02&&y<4.54)return NONE;
            return x>=-4.68&&x<A&&y>=1.95&&y<6.93?base:abs(x)<7.36&&y>=-4.88&&y<=1.15?.018:0;
        }
        if(y<=-B-.059-R||abs(x)>=A+.059+R)return levels[k];
        if(k==1&&x>=A&&(lane1||lane2))return H;
        if(k==2&&x<=start&&y>=4.44+R&&(x<=start-R||lane2))return K;
        return NONE;
    }
    private double height(double x,double y,int k){
        double h=raw(x,y,k);
        if(!Double.isFinite(h)||k>=3)return h;
        if(k==0&&sq(x-.1)+sq(y+2.17)<sq(1.358)||blocked(x,y,k))return NONE;
        if(x< -17.4+R||x>28-R||y< -34+R||y>49.4-R)return NONE;
        if(k==0&&(x< -16.75&&abs(y+1.2)<1.55||x>27.5&&abs(y+2.6)<1.55))return NONE;
        if(k>0&&x>13.075&&y>Y-.076-R&&y<Y+.076+R)return NONE;
        if(k>0&&x>21.5-R&&abs(y-rear)<R+.031)return NONE;
        if(k==1&&x>13.1&&x<23.66&&y>-7.22&&y<4.12)return NONE;
        if(k==2&&x< -12.8&&y>6.7&&y<7.54)return NONE;
        if(k==2&&x< -8.1&&x> -8.39&&y>4.1&&y<4.69)return NONE;
        return h;
    }
    Point sample(double x,double y,double last){
        Point hit=null;
        double best=.217;
        for(int k=0;k<5;k++){
            if(k<3&&(last<levels[k]-.22||last>levels[k]+.69))continue;
            double h=height(x,y,k),delta=abs(h-last);
            if(delta<best){best=delta;hit=new Point(x,y,h,k);}
        }
        return hit;
    }
    Point move(Point p,double dx,double dy){
        int n=max(1,(int)ceil(hypot(dx,dy)/.038));
        for(int j=0;j<n;j++){
            double x=p.x+dx/n,y=p.y+dy/n;
            var a=sample(x,y,p.z);
            if(a!=null){p=a;continue;}
            if(dx!=0&&(a=sample(x,p.y,p.z))!=null)p=a;
            if(dy!=0&&(a=sample(p.x,y,p.z))!=null)p=a;
        }
        return p;
    }
    boolean near(Point p,String name){
        double[] a=stops.get(name);
        return p!=null&&a!=null&&p.k==a[2]&&hypot(p.x-a[0],p.y-a[1])<2.4;
    }
}
