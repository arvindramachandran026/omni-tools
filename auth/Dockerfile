# Copy the oauth2-proxy binary out of the distroless official image
FROM quay.io/oauth2-proxy/oauth2-proxy:v7.6.0 AS proxy

# Build our runnable image from alpine (has /bin/sh for the entrypoint script)
FROM alpine:3.19

COPY --from=proxy /bin/oauth2-proxy /bin/oauth2-proxy

RUN mkdir -p /etc/oauth2-proxy
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
