# Included rather than inherited: in nginx, a `location` that declares any
# add_header of its own discards every add_header from the enclosing scope.
# Each location that sets caching headers therefore includes this file too.

add_header X-Content-Type-Options "nosniff"                        always;
add_header X-Frame-Options        "DENY"                           always;
add_header Referrer-Policy        "strict-origin-when-cross-origin" always;
add_header Cross-Origin-Opener-Policy "same-origin"                always;
add_header Permissions-Policy     "geolocation=(), camera=(), microphone=()" always;

# Enable once the site is served over HTTPS; sending it over plain HTTP does
# nothing, and getting it wrong locks clients out of the domain.
# add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
