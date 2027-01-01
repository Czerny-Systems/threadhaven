
// Purpose: Threadhaven domain algorithms mirrored server-side; the backend
// defines truth for sizing, grading, ease, yardage, costing, and pricing.
namespace Threadhaven.Api;

/// <summary>Client body measurements in inches.</summary>
public record Measurements(double Bust, double Waist, double Hip, double Height,
    double Shoulder, double Neck, double ArmLength, double Inseam,
    double BackLength, double Thigh);

/// <summary>Pure sewing-studio algorithms; no I/O, fully unit-testable.</summary>
public static class SewingMath
{
    /// <summary>Standard size chart anchors (size, bust, waist, hip).</summary>
    public static readonly (string Size, double Bust, double Waist, double Hip)[] SizeChart =
    {
        ("00",31,24,34),("0",32,25,35),("2",33,26,36),("4",34,27,37),
        ("6",35,28,38),("8",36.5,29.5,39.5),("10",38,31,41),("12",39.5,32.5,42.5),
        ("14",41,34,44),("16",43,36,46),("18",45,38,48),("20",47,40,50),
        ("22",49,42,52),("24",51,44,54),("26",53,46,56),("28",55,48,58),
    };

    /// <summary>Nearest chart size by weighted distance.</summary>
    public static string RecommendSize(Measurements m, string garment = "dress")
    {
        var (wb, ww, wh) = garment switch
        {
            "skirt" => (0.2, 1.2, 1.4),
            "jacket" or "suit" => (1.4, 0.8, 0.6),
            _ => (1.2, 1.0, 1.0),
        };
        return SizeChart.OrderBy(r =>
            wb * Math.Abs(r.Bust - m.Bust) + ww * Math.Abs(r.Waist - m.Waist)
            + wh * Math.Abs(r.Hip - m.Hip)).First().Size;
    }

    /// <summary>Grade measurements by size steps using standard increments.</summary>
    public static Measurements Grade(Measurements b, int steps) => b with
    {
        Bust = b.Bust + steps, Waist = b.Waist + steps, Hip = b.Hip + steps,
        Shoulder = b.Shoulder + 0.25 * steps, Neck = b.Neck + 0.125 * steps,
        ArmLength = b.ArmLength + 0.25 * steps,
        BackLength = b.BackLength + 0.25 * steps, Thigh = b.Thigh + 0.5 * steps,
    };

    /// <summary>Wearing ease by garment and fit preference.</summary>
    public static (double Bust, double Waist, double Hip) Ease(string garment, string fit)
    {
        var table = new Dictionary<(string, string), (double, double, double)>
        {
            [("gown","close")] = (1, .5, 1.5), [("gown","tailored")] = (2, 1, 2.5),
            [("gown","relaxed")] = (3, 2, 4), [("gown","oversized")] = (5, 4, 6),
            [("dress","close")] = (1.5, .75, 2), [("dress","tailored")] = (2.5, 1.5, 3),
            [("dress","relaxed")] = (4, 2.5, 4.5), [("dress","oversized")] = (6, 5, 7),
            [("jacket","tailored")] = (4, 3.5, 4), [("suit","tailored")] = (3.5, 3, 3.5),
            [("skirt","tailored")] = (0, 1, 2.5), [("blouse","tailored")] = (3.5, 3.5, 3.5),
        };
        return table.TryGetValue((garment, fit), out var e) ? e : (2.5, 1.5, 3);
    }

    /// <summary>Fabric yards to buy, rounded up to the eighth yard.</summary>
    public static double Yardage(string garment, Measurements m, double widthIn,
        double shrinkagePct = 0, bool nap = false)
    {
        var baseYards = garment switch
        {
            "gown" => 5.5, "dress" => 3.25, "jacket" => 2.25,
            "suit" => 3.5, "skirt" => 1.75, _ => 1.75,
        };
        var sizeFactor = Math.Max(0.85, (m.Bust + m.Hip) / 76.0);
        var yards = baseYards * sizeFactor * Math.Pow(45.0 / widthIn, 0.82);
        if (nap) yards *= 1.12;
        yards *= 1 + shrinkagePct / 100.0;
        return Math.Ceiling(yards * 8) / 8;
    }

    /// <summary>Project price from materials, labor, overhead, and margin.</summary>
    public static (double Price, double Deposit, double Balance) Costing(
        double fabricYards, double pricePerYard, double notions, double laborMinutes,
        double laborRate, double overheadPct, double marginPct, bool rush = false)
    {
        var subtotal = fabricYards * pricePerYard + notions
            + laborMinutes / 60.0 * laborRate;
        var overhead = subtotal * overheadPct / 100.0;
        var rushFee = rush ? (subtotal + overhead) * 0.35 : 0;
        var price = Math.Round((subtotal + overhead + rushFee)
            / (1 - marginPct / 100.0), 2);
        return (price, Math.Round(price / 2, 2), Math.Round(price - price / 2, 2));
    }

    /// <summary>Icon mood from inactivity, mirroring the client algorithm.</summary>
    public static string IconMood(int daysInactive, int deliveredToday = 0) =>
        deliveredToday > 0 ? "celebrating"
        : daysInactive >= 30 ? "sleeping"
        : daysInactive >= 7 ? "angry"
        : daysInactive >= 4 ? "sad"
        : daysInactive >= 2 ? "worried"
        : daysInactive == 0 ? "happy" : "content";
}
