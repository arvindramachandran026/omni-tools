FROM quay.io/oauth2-proxy/oauth2-proxy:v7.7.1

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]
