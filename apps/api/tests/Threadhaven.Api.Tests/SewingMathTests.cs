
// Purpose: backend algorithm tests — sizing, grading, yardage, costing, mood.
using Threadhaven.Api;
using Xunit;

namespace Threadhaven.Api.Tests;

public class SewingMathTests
{
    private static readonly Measurements Sample =
        new(38, 30, 41, 66, 15.5, 13.5, 24, 30, 16, 23);

    [Fact] public void RecommendSize_NearChart()
        => Assert.Contains(SewingMath.RecommendSize(Sample), new[] { "8", "10", "12" });

    [Fact] public void Grade_AddsIncrements()
    {
        var g = SewingMath.Grade(Sample, 2);
        Assert.Equal(40, g.Bust); Assert.Equal(16, g.Shoulder);
        Assert.Equal(Sample.Height, g.Height);
    }

    [Fact] public void Yardage_WiderFabricNeedsLess()
        => Assert.True(SewingMath.Yardage("gown", Sample, 60)
            < SewingMath.Yardage("gown", Sample, 45));

    [Fact] public void Costing_DepositPlusBalanceEqualsPrice()
    {
        var (price, deposit, balance) =
            SewingMath.Costing(5, 28, 38, 720, 45, 15, 25);
        Assert.Equal(price, deposit + balance, 1);
    }

    [Fact] public void Mood_Spectrum()
    {
        Assert.Equal("happy", SewingMath.IconMood(0));
        Assert.Equal("angry", SewingMath.IconMood(10));
        Assert.Equal("sleeping", SewingMath.IconMood(45));
        Assert.Equal("celebrating", SewingMath.IconMood(10, 1));
    }
}
