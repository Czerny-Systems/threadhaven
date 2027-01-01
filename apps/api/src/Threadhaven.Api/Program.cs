
// Purpose: Threadhaven API host — versioned routes, problem details,
// rate limiting, security headers, health. Backend defines truth.
using System.Threading.RateLimiting;
using Threadhaven.Api;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
        RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "local",
            _ => new FixedWindowRateLimiterOptions
            { PermitLimit = 240, Window = TimeSpan.FromMinutes(1) }));
});
var corsOrigins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>()
    ?? new[] { "http://localhost:5173" };
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(corsOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseRateLimiter();
app.UseCors();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["X-Frame-Options"] = "DENY";
    ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
    await next();
});

var clients = new List<object>
{
    new { id = "c1", name = "Amara Osei", size = "10" },
    new { id = "c2", name = "Beatriz Lima", size = "4" },
};
var orders = new List<Dictionary<string, object>>
{
    new() { ["id"] = "TH-1041", ["client"] = "Amara Osei",
        ["garment"] = "Plum silk gala gown", ["status"] = "sewing", ["price"] = 1450 },
};

app.MapGet("/health", () => Results.Ok(new { status = "ok", service = "threadhaven-api" }));
app.MapGet("/api/v1/meta", () => Results.Ok(new
{
    product = "Threadhaven", company = "Czerny Systems",
    website = "https://www.czernysystems.com", version = "1.0.0",
}));
app.MapGet("/api/v1/size-chart", () => Results.Ok(SewingMath.SizeChart.Select(r =>
    new { size = r.Size, bust = r.Bust, waist = r.Waist, hip = r.Hip })));
app.MapPost("/api/v1/fit/recommend-size", (FitRequest req) => Results.Ok(new
{
    size = SewingMath.RecommendSize(req.Measurements, req.Garment),
    ease = new { bust = SewingMath.Ease(req.Garment, req.Fit).Bust,
        waist = SewingMath.Ease(req.Garment, req.Fit).Waist,
        hip = SewingMath.Ease(req.Garment, req.Fit).Hip },
}));
app.MapPost("/api/v1/fit/grade", (GradeRequest req) =>
    Results.Ok(SewingMath.Grade(req.Measurements, req.Steps)));
app.MapPost("/api/v1/fit/yardage", (YardageRequest req) => Results.Ok(new
{
    buyYards = SewingMath.Yardage(req.Garment, req.Measurements, req.FabricWidthIn,
        req.ShrinkagePct, req.Nap),
}));
app.MapPost("/api/v1/costing/quote", (CostingRequest req) =>
{
    var (price, deposit, balance) = SewingMath.Costing(req.FabricYards,
        req.FabricPricePerYard, req.NotionsCost, req.LaborMinutes,
        req.LaborRatePerHour, req.OverheadPct, req.MarginPct, req.Rush);
    return Results.Ok(new { price, deposit, balance });
});
app.MapGet("/api/v1/clients", () => Results.Ok(clients));
app.MapGet("/api/v1/orders", () => Results.Ok(orders));
app.MapPost("/api/v1/orders", (OrderRequest req) =>
{
    if (string.IsNullOrWhiteSpace(req.Client) || req.Price <= 0)
        return Results.Problem("Client and a positive price are required.",
            statusCode: StatusCodes.Status400BadRequest);
    var order = new Dictionary<string, object>
    {
        ["id"] = $"TH-{1046 + orders.Count}", ["client"] = req.Client,
        ["garment"] = req.Garment, ["status"] = "consult", ["price"] = req.Price,
    };
    orders.Add(order);
    return Results.Created($"/api/v1/orders/{order["id"]}", order);
});
app.MapGet("/api/v1/plans", () => Results.Ok(new[]
{
    new { id = "free", name = "Atelier Free", monthly = 0.0, yearly = 0.0 },
    new { id = "pro", name = "Atelier Pro", monthly = 14.99, yearly = 119.99 },
    new { id = "studio", name = "Studio", monthly = 29.99, yearly = 239.99 },
    new { id = "lifetime", name = "Lifetime", monthly = 249.99, yearly = 249.99 },
}));
app.MapPost("/api/v1/billing/checkout", () => Results.Problem(
    "Checkout is not configured. Set Stripe keys at deployment; entitlements " +
    "activate only through Stripe's signed webhook. Nothing was charged.",
    statusCode: StatusCodes.Status501NotImplemented));
app.MapGet("/api/v1/mood/{days:int}", (int days) =>
    Results.Ok(new { mood = SewingMath.IconMood(days) }));

app.Run();

/// <summary>Fit recommendation request.</summary>
public record FitRequest(Measurements Measurements, string Garment, string Fit);
/// <summary>Grading request.</summary>
public record GradeRequest(Measurements Measurements, int Steps);
/// <summary>Yardage request.</summary>
public record YardageRequest(string Garment, Measurements Measurements,
    double FabricWidthIn, double ShrinkagePct, bool Nap);
/// <summary>Costing quote request.</summary>
public record CostingRequest(double FabricYards, double FabricPricePerYard,
    double NotionsCost, double LaborMinutes, double LaborRatePerHour,
    double OverheadPct, double MarginPct, bool Rush);
/// <summary>Order creation request.</summary>
public record OrderRequest(string Client, string Garment, double Price);
