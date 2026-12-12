FROM quay.io/oauth2-proxy/oauth2-proxy:v7.6.0

RUN mkdir -p /etc/oauth2-proxy
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
