package campus;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.ResourceHttpRequestHandler;

/** The release packer indexes only immutable files shipped inside this exact JAR.
 * Requests still pass through Spring Security and MVC's handler selection.
 * Dynamic pages, APIs and developer builds retain their normal policies.
 */
@Configuration
@ConditionalOnWebApplication
class WebAssets implements WebMvcConfigurer, HandlerInterceptor {
    private record Asset(String identity, String gzip, long bytes, String type) {}
    private final Map<String,Asset> files = new HashMap<>();

    WebAssets() throws IOException {
        try (var in = getClass().getResourceAsStream("/web115/assets.tsv")) {
            if (in == null) return;
            var reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
            for (String line; (line = reader.readLine()) != null;) {
                String[] f = line.split("\t");
                files.put("/" + f[0], new Asset(f[1], f[2], Long.parseLong(f[3]), f[4]));
            }
        }
    }

    @Override public void addInterceptors(InterceptorRegistry registry) {
        if (!files.isEmpty()) registry.addInterceptor(this);
    }

    // An explicit refusal overrides a wildcard. A missing header gets identity.
    static boolean acceptsGzip(HttpServletRequest req) {
        double gzip = -1, any = 0, identity = -1;
        for (String value : Collections.list(req.getHeaders("Accept-Encoding"))) {
            for (String token : value.split(",")) {
                String[] parts = token.trim().split(";", -1);
                double weight = 1;
                if (parts.length > 1) {
                    String[] param = parts[1].trim().split("=", 2);
                    if (parts.length != 2 || param.length != 2 || !"q".equalsIgnoreCase(param[0].trim())) continue;
                    try { weight = Double.parseDouble(param[1].trim()); }
                    catch (NumberFormatException e) { weight = 0; }
                    if (!(weight >= 0 && weight <= 1)) weight = 0;
                }
                String encoding = parts[0].trim();
                if ("gzip".equalsIgnoreCase(encoding)) gzip = weight;
                else if ("*".equals(encoding)) any = weight;
                else if ("identity".equalsIgnoreCase(encoding)) identity = weight;
            }
        }
        double chosen = gzip < 0 ? any : gzip;
        return chosen > 0 && chosen >= identity;
    }

    @Override public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler)
            throws IOException {
        if (!(handler instanceof ResourceHttpRequestHandler)) return true;
        boolean head = "HEAD".equals(req.getMethod());
        if (!head && !"GET".equals(req.getMethod())) return true;
        Asset asset = files.get(req.getServletPath());
        if (asset == null) return true;
        // Unversioned URLs require revalidation. Never grant a stale lifetime.
        res.setHeader("Cache-Control", "private, no-cache");
        if (asset.bytes > 0) res.addHeader("Vary", "Accept-Encoding");
        boolean encoded = asset.bytes > 0 && req.getHeader("Range") == null && acceptsGzip(req);
        String etag = "\"" + (encoded ? asset.gzip : asset.identity) + "\"";
        res.setHeader("ETag", etag);
        if (new ServletWebRequest(req, res).checkNotModified(etag)) return false;
        // Spring handles uncompressed clients, partial responses and media seeking.
        if (!encoded) return true;
        res.setContentType(asset.type);
        res.setHeader("Content-Encoding", "gzip");
        res.setContentLengthLong(asset.bytes);
        if (!head) {
            try (var in = getClass().getResourceAsStream("/web115/" + asset.gzip + ".gz")) {
                if (in == null) throw new IOException("Missing packed asset");
                in.transferTo(res.getOutputStream());
            }
        }
        return false;
    }
}
