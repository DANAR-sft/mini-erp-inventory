using MiniErp.Domain.Entities;
using MiniErp.Domain.Enums;
using MiniErp.Domain.Exceptions;

namespace MiniErp.UnitTests.Domain;

public class PurchaseOrderTests
{
    [Fact]
    public void RecalculateTotals_WithMultipleItemsAndTax_ShouldCalculateExactAmounts()
    {
        // Arrange
        var po = new PurchaseOrder
        {
            TaxRate = 0.11m, // PPN 11%
            Items = new List<PurchaseOrderItem>
            {
                new() { Quantity = 2, UnitCost = 1500000m }, // 3.000.000
                new() { Quantity = 3, UnitCost = 250500m }   // 751.500
            }
        };

        // Act
        po.RecalculateTotals();

        // Assert
        Assert.Equal(3751500m, po.SubTotal);
        Assert.Equal(412665m, po.TaxAmount);    // 3.751.500 * 0.11
        Assert.Equal(4164165m, po.GrandTotal);
    }

    [Fact]
    public void RecalculateTotals_WithDecimalTax_ShouldRoundToTwoDecimalPlaces()
    {
        // Arrange
        var po = new PurchaseOrder
        {
            TaxRate = 0.11m,
            Items = new List<PurchaseOrderItem>
            {
                new() { Quantity = 1, UnitCost = 333.33m } // 333.33 * 0.11 = 36.6663
            }
        };

        // Act
        po.RecalculateTotals();

        // Assert
        Assert.Equal(333.33m, po.SubTotal);
        Assert.Equal(36.67m, po.TaxAmount);
        Assert.Equal(370.00m, po.GrandTotal);
    }

    [Fact]
    public void StateMachine_ValidLifecycle_DraftToSubmittedToReceived_ShouldSucceed()
    {
        // Arrange
        var po = new PurchaseOrder
        {
            Items = new List<PurchaseOrderItem>
            {
                new() { ProductId = Guid.NewGuid(), Quantity = 5, UnitCost = 100000m }
            }
        };

        // Act & Assert: Draft -> Submitted
        Assert.Equal(PurchaseOrderStatus.Draft, po.Status);
        po.Submit();
        Assert.Equal(PurchaseOrderStatus.Submitted, po.Status);

        // Act & Assert: Submitted -> Received
        po.MarkAsReceived();
        Assert.Equal(PurchaseOrderStatus.Received, po.Status);
        Assert.NotNull(po.ReceivedAt);
    }

    [Fact]
    public void Submit_WhenItemsEmpty_ShouldThrowDomainException()
    {
        // Arrange
        var po = new PurchaseOrder();

        // Act & Assert
        var ex = Assert.Throws<DomainException>(() => po.Submit());
        Assert.Contains("minimal 1 item", ex.Message);
    }

    [Fact]
    public void MarkAsReceived_WhenStillDraft_ShouldThrowDomainException()
    {
        // Arrange
        var po = new PurchaseOrder
        {
            Status = PurchaseOrderStatus.Draft,
            Items = new List<PurchaseOrderItem>
            {
                new() { ProductId = Guid.NewGuid(), Quantity = 2, UnitCost = 50000m }
            }
        };

        // Act & Assert
        var ex = Assert.Throws<DomainException>(() => po.MarkAsReceived());
        Assert.Contains("berstatus Submitted", ex.Message);
    }

    [Fact]
    public void MarkAsReceived_WhenAlreadyReceived_ShouldPreventDoubleReceiving()
    {
        // Arrange
        var po = new PurchaseOrder { Status = PurchaseOrderStatus.Received };

        // Act & Assert
        Assert.Throws<DomainException>(() => po.MarkAsReceived());
    }

    [Fact]
    public void Cancel_WhenAlreadyReceived_ShouldThrowDomainException()
    {
        // Arrange
        var po = new PurchaseOrder { Status = PurchaseOrderStatus.Received };

        // Act & Assert
        var ex = Assert.Throws<DomainException>(() => po.Cancel());
        Assert.Contains("tidak dapat dibatalkan", ex.Message);
    }

    [Fact]
    public void Cancel_WhenSubmitted_ShouldTransitionToCancelled()
    {
        // Arrange
        var po = new PurchaseOrder { Status = PurchaseOrderStatus.Submitted };

        // Act
        po.Cancel();

        // Assert
        Assert.Equal(PurchaseOrderStatus.Cancelled, po.Status);
    }
}
