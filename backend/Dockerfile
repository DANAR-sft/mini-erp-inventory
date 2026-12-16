# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

# Salin file solution dan .csproj terlebih dahulu untuk memanfaatkan Docker layer caching
COPY MiniErp.slnx ./
COPY src/MiniErp.Domain/MiniErp.Domain.csproj src/MiniErp.Domain/
COPY src/MiniErp.Application/MiniErp.Application.csproj src/MiniErp.Application/
COPY src/MiniErp.Infrastructure/MiniErp.Infrastructure.csproj src/MiniErp.Infrastructure/
COPY src/MiniErp.API/MiniErp.API.csproj src/MiniErp.API/
COPY tests/MiniErp.UnitTests/MiniErp.UnitTests.csproj tests/MiniErp.UnitTests/

RUN dotnet restore MiniErp.slnx

# Salin seluruh source code dan publish aplikasi API
COPY . .
WORKDIR /src/src/MiniErp.API
RUN dotnet publish MiniErp.API.csproj -c Release -o /app/publish --no-restore

# Stage 2: Runtime Image (Hemat RAM untuk Render Free Tier)
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app

# Install libfontconfig1 agar QuestPDF & ClosedXML berjalan stabil di container Linux
RUN apt-get update \
    && apt-get install -y --no-install-recommends libfontconfig1 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/publish .

# Gunakan variabel PORT dinamis yang disuntikkan Render (default 8080 jika dijalankan lokal)
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://+:${PORT:-8080} dotnet MiniErp.API.dll"]
