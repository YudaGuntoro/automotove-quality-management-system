# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["Nusakarya.AQMS.API/Nusakarya.AQMS.API.csproj", "Nusakarya.AQMS.API/"]
COPY ["Nusakarya.AQMS.Application/Nusakarya.AQMS.Application.csproj", "Nusakarya.AQMS.Application/"]
COPY ["Nusakarya.AQMS.Domain/Nusakarya.AQMS.Domain.csproj", "Nusakarya.AQMS.Domain/"]
COPY ["Nusakarya.AQMS.Infrastructure/Nusakarya.AQMS.Infrastructure.csproj", "Nusakarya.AQMS.Infrastructure/"]
RUN dotnet restore "Nusakarya.AQMS.API/Nusakarya.AQMS.API.csproj"
COPY . .
RUN dotnet publish "Nusakarya.AQMS.API/Nusakarya.AQMS.API.csproj" -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
RUN adduser --disabled-password --home /app --gecos "" aqms && chown -R aqms /app
USER aqms
COPY --from=build --chown=aqms:aqms /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "Nusakarya.AQMS.API.dll"]
