package campus;

import jakarta.servlet.*;
import jakarta.servlet.http.*;

import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.LinkedHashMap;

@Configuration
class Security {
    @Bean
    BCryptPasswordEncoder encoder() {
        return new BCryptPasswordEncoder(11);
    }

    @Bean
    UserDetailsService users(JdbcTemplate db) {
        return name ->
                db
                        .query(
                                "select * from account where username=?",
                                (r, i) ->
                                        User.withUsername(r.getString("username"))
                                                .password(r.getString("password_hash"))
                                                .roles(r.getString("role"))
                                                .build(),
                                name)
                        .stream()
                        .findFirst()
                        .orElseThrow(() -> new UsernameNotFoundException("账号或密码有误"));
    }

    @Bean
    @ConditionalOnWebApplication
    SecurityFilterChain web(HttpSecurity http, JdbcTemplate db) throws Exception {
        // Limit the import map and the mesh decoder to the native game.
        http.addFilterAfter(new OncePerRequestFilter(){
            protected void doFilterInternal(HttpServletRequest q,HttpServletResponse r,FilterChain chain)throws IOException,ServletException{
                String page=q.getServletPath();
                // Only the matching bundled page may run its pinned inline script.
                if(page.startsWith("/native/") || page.equals("/DKU-Resources-91.html")) {
                    String script=switch(page) {
                        case "/native/npc-director/editor.html" -> "'wasm-unsafe-eval' 'sha256-bJLFtnsNsFXaLlhzahSX+vOx+KMfDCcnRZTQ+QBpXA8='";
                        case "/native/community.html" -> "";
                        case "/DKU-Resources-91.html" -> "'sha256-BRQ18TZJnMzhUqWA6ZFWMoDMkCEoxwn7d68I1c3jdHY='";
                        default -> "'wasm-unsafe-eval' 'sha256-himuDWmHJj9k7NqZPO91aLforE+939ndLhAWdZKgCrc='";
                    };
                    boolean tabletApp=page.equals("/native/community.html");
                    if(tabletApp)r.setHeader("X-Frame-Options","SAMEORIGIN");
                    String base=page.equals("/native/lab/")||page.equals("/native/lab/index.html")?"'self'":"'none'";
                    r.setHeader("Content-Security-Policy","default-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self' "+script+"; object-src 'none'; base-uri "+base+"; frame-ancestors "+(tabletApp?"'self'":"'none'"));
                }
                if(page.equals("/index.html") && "journal".equals(q.getParameter("app"))){
                    r.setHeader("X-Frame-Options","SAMEORIGIN");
                    r.setHeader("Content-Security-Policy","default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
                }
                if(page.equals("/api/pond/ws") || page.equals("/api/arcade/ws")){
                    String origin=q.getHeader("Origin");
                    String host=q.getHeader("Host");
                    if(host==null||!((q.isSecure()?"https://":"http://")+host).equals(origin)||(!q.isSecure()&&!q.getRemoteAddr().equals("127.0.0.1")&&!q.getRemoteAddr().equals("0:0:0:0:0:0:0:1"))){r.sendError(403);return;}
                }
                if(page.startsWith("/hub/")||page.equals("/social.html")||page.equals("/rooms.html")||page.equals("/world.html")||page.equals("/profile.html")||page.equals("/forum/index.html")||page.equals("/forum/")){
                    // Only the same-origin campus can host these local applications.
                    r.setHeader("X-Frame-Options","SAMEORIGIN");
                    r.setHeader("Content-Security-Policy","default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
                }
                chain.doFilter(q,r);
            }
        },org.springframework.security.web.header.HeaderWriterFilter.class);
        return http.authorizeHttpRequests(
                        a ->
                                a.dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR)
                                        .permitAll()
                                        .requestMatchers("/review.js").hasRole("DEVELOPER")
                                        .requestMatchers(
                                                "/",
                                                "/arcade/**","/index.html","/meet/**","/native/**","/hub/**","/assets/**","/vendor/**","/walk.html","/design/**",
                                                "/profile.html","/lobby.js","/lobby.css","/world.html","/world.js","/world.css","/campus.css","/gestures.js",
                                                "/forum/","/forum/index.html","/forum/styles.css","/forum/market.js","/forum/assets/hero.jpg",
                                                "/campus-space.html","/DKU-Resources-91.html",
                                                "/rooms.html","/channels.js","/channels.css","/workspace.css","/ocean.css","/reef.css","/current.css","/tides.css","/sky.css","/campus-space.css","/campus-space.js","/space-directory.js","/space-bodies.css","/social.html","/social-hub.css","/social-hub.js","/social-posts.js","/social-live.css","/social-live.js",
                                                "/app.js",
                                                "/ui.js",
                                                "/work.js",
                                                "/legacy.js",
                                                "/book.css",
                                                "/journal/**",
                                                "/error",
                                                "/api/**",
                                                "/go/**")
                                        .permitAll()
                                        .anyRequest()
                                        .denyAll())
                .requestCache(c -> c.disable())
                .formLogin(
                        f ->
                                f.loginProcessingUrl("/login")
                                        .successHandler((q, r, a) -> {
                                            q.getSession().setAttribute("session_epoch",db.queryForObject(
                                                "select session_epoch from account where username=?",Long.class,a.getName()));
                                            PlayerBridge.register(q.getSession(),a.getName(),(long)q.getSession().getAttribute("session_epoch"),
                                                "Godot".equals(q.getHeader("X-Campus-Client"))?"Godot":"Web");
                                            r.setStatus(204);
                                        })
                                        .failureHandler((q, r, e) -> r.sendError(401)))
                .logout(
                        l ->
                                l.logoutUrl("/logout")
                                        .invalidateHttpSession(true)
                                        .deleteCookies("JSESSIONID")
                                        .logoutSuccessHandler((q, r, a) -> r.setStatus(204)))
                .headers(
                        h ->
                                h.contentSecurityPolicy(
                                        c ->
                                                c.policyDirectives(
                                                        "default-src 'self'; img-src 'self' data:;"
                                                            + " object-src 'none'; base-uri 'none';"
                                                            + " frame-ancestors 'none'")))
                .addFilterAfter(new SessionCheck(db), UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(new Attempts(), UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    static boolean current(JdbcTemplate db,HttpSession session,String name) {
        if(session==null)return false;
        var issued=session.getAttribute("session_epoch");
        Long epoch=db.queryForObject("select session_epoch from account where username=?",Long.class,name);
        return epoch!=null && (epoch.equals(issued) || (issued==null && epoch==0L));
    }
    static final class SessionCheck extends OncePerRequestFilter {
        private final JdbcTemplate db;
        SessionCheck(JdbcTemplate db){this.db=db;}
        protected void doFilterInternal(HttpServletRequest q,HttpServletResponse r,FilterChain chain)
                throws IOException,ServletException {
            var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if(auth!=null && q.getServletPath().startsWith("/api/") && !current(db,q.getSession(false),auth.getName())) {
                if(q.getSession(false)!=null)q.getSession().invalidate();
                org.springframework.security.core.context.SecurityContextHolder.clearContext();
                r.sendError(401);
                return;
            }
            chain.doFilter(q,r);
        }
    }

    static final class Attempts extends OncePerRequestFilter {
        private final LinkedHashMap<String, Bucket> attempts = new LinkedHashMap<>();

        record Bucket(long since, int count) {}

        synchronized boolean allowed(String ip) {
            long now = System.currentTimeMillis();
            attempts.entrySet().removeIf(e -> now - e.getValue().since() >= 60_000);
            Bucket old = attempts.getOrDefault(ip, new Bucket(now, 0));
            if (old.count() >= 30 || (!attempts.containsKey(ip) && attempts.size() >= 10_000))
                return false;
            attempts.put(ip, new Bucket(old.since(), old.count() + 1));
            return true;
        }

        protected void doFilterInternal(
                HttpServletRequest q, HttpServletResponse r, FilterChain chain)
                throws IOException, ServletException {
            if (("POST".equals(q.getMethod()) || "PUT".equals(q.getMethod()))
                    && (q.getServletPath().equals("/login")
                            || q.getServletPath().equals("/api/register")
                            || q.getServletPath().equals("/api/me/security")
                            || q.getServletPath().equals("/api/desktop/drafts"))
                    && !allowed(q.getRemoteAddr())) {
                r.setStatus(429);
                return;
            }
            chain.doFilter(q, r);
        }
    }
}
