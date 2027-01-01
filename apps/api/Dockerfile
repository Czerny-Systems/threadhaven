FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY src/Threadhaven.Api/ ./Threadhaven.Api/
COPY README.md LICENSE ./
RUN dotnet publish Threadhaven.Api/Threadhaven.Api.csproj -c Release -o /app
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Threadhaven.Api.dll"]
