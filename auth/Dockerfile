FROM alpine:3.19

# TARGETARCH is auto-set by Docker BuildKit to the build target arch (amd64 / arm64)
ARG TARGETARCH=amd64

# ca-certificates: required for TLS connections to Google OAuth servers
# wget: used to download oauth2-proxy binary (removed after install)
RUN apk add --no-cache ca-certificates \
    && apk add --no-cache --virtual .build-deps wget tar \
    && wget -qO /tmp/oauth2-proxy.tar.gz \
       "https://github.com/oauth2-proxy/oauth2-proxy/releases/download/v7.6.0/oauth2-proxy-v7.6.0.linux-${TARGETARCH}.tar.gz" \
    && tar -xzf /tmp/oauth2-proxy.tar.gz -C /tmp \
    && mv /tmp/oauth2-proxy-v7.6.0.linux-${TARGETARCH}/oauth2-proxy /bin/oauth2-proxy \
    && chmod +x /bin/oauth2-proxy \
    && rm -rf /tmp/* \
    && apk del .build-deps

RUN mkdir -p /data /templates
COPY entrypoint.sh /entrypoint.sh
COPY templates/ /templates/
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
