FROM mcr.microsoft.com/dotnet/sdk:10.0

WORKDIR /challenge

COPY . .

RUN dotnet restore

CMD ["dotnet", "test", "--no-restore", "--logger", "trx;LogFileName=results.trx", "--results-directory", "/results"]