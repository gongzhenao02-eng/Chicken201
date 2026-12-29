package campus;

import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Keep relative links and deep links working in the combined Web and Spring build. */
@Configuration
@ConditionalOnWebApplication
class CampusPages implements WebMvcConfigurer {
    @Override
    public void addViewControllers(ViewControllerRegistry pages) {
        for (String directory : new String[]{"/native/", "/native/lab/", "/forum/", "/hub/", "/meet/"}) {
            pages.addViewController(directory).setViewName("forward:" + directory + "index.html");
        }
        pages.addRedirectViewController("/walk.html", "/native/index.html").setKeepQueryParams(true);
    }
}
