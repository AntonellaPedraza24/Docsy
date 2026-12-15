FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY backend/Docsy.Api/Docsy.Api.csproj backend/Docsy.Api/
RUN dotnet restore backend/Docsy.Api/Docsy.Api.csproj
COPY backend/Docsy.Api/ backend/Docsy.Api/
RUN dotnet publish backend/Docsy.Api/Docsy.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
COPY --from=build /app/publish .
USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
ENV PORT=8080
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 \
    CMD curl --fail --silent http://127.0.0.1:${PORT:-8080}/health || exit 1
ENTRYPOINT ["sh", "-c", "export ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080}; exec dotnet Docsy.Api.dll"]
