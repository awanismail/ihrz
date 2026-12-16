# Self-hosted iHorizon image (Bun runtime).
FROM oven/bun:1

# git is needed to install the horizondb git dependency.
RUN apt-get update \
	&& apt-get install -y --no-install-recommends git ca-certificates \
	&& rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json bunfig.toml ./
RUN bun install --production

COPY . .
# The bot writes its shard bundle and resources into /app at startup.
RUN chown -R bun:bun /app
USER bun

CMD ["bun", "src/index.ts"]
