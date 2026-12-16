using MiniErp.Domain.Entities;
using MiniErp.Domain.Exceptions;

namespace MiniErp.UnitTests.Domain;

public class WarehouseStockTests
{
    [Fact]
    public void AddStock_WithPositiveAmount_ShouldIncreaseQuantity()
    {
        // Arrange
        var stock = new WarehouseStock { Quantity = 10 };

        // Act
        stock.AddStock(5);

        // Assert
        Assert.Equal(15, stock.Quantity);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(-50)]
    public void AddStock_WithZeroOrNegativeAmount_ShouldThrowDomainException(int invalidAmount)
    {
        // Arrange
        var stock = new WarehouseStock { Quantity = 10 };

        // Act & Assert
        var ex = Assert.Throws<DomainException>(() => stock.AddStock(invalidAmount));
        Assert.Contains("lebih dari 0", ex.Message);
    }

    [Fact]
    public void DeductStock_WithValidAmount_ShouldDecreaseQuantity()
    {
        // Arrange
        var stock = new WarehouseStock { Quantity = 10 };

        // Act
        stock.DeductStock(4);

        // Assert
        Assert.Equal(6, stock.Quantity);
    }

    [Fact]
    public void DeductStock_ExactAvailableAmount_ShouldReachZeroSuccessfully()
    {
        // Arrange
        var stock = new WarehouseStock { Quantity = 5 };

        // Act
        stock.DeductStock(5);

        // Assert
        Assert.Equal(0, stock.Quantity);
    }

    [Fact]
    public void DeductStock_ExceedingAvailableQuantity_ShouldThrowDomainExceptionAndNotModifyStock()
    {
        // Arrange
        var stock = new WarehouseStock { Quantity = 5 };

        // Act & Assert
        var ex = Assert.Throws<DomainException>(() => stock.DeductStock(6));
        Assert.Contains("Stok tidak mencukupi", ex.Message);
        Assert.Equal(5, stock.Quantity); // Pastikan state tidak berubah
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-3)]
    public void DeductStock_WithZeroOrNegativeAmount_ShouldThrowDomainException(int invalidAmount)
    {
        // Arrange
        var stock = new WarehouseStock { Quantity = 10 };

        // Act & Assert
        Assert.Throws<DomainException>(() => stock.DeductStock(invalidAmount));
    }
}
