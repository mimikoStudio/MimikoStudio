import { supabase } from './supabase';

/**
 * Validate if stock is sufficient
 * @param productId Product ID
 * @param requestedQuantity Requested quantity
 * @returns Validation result
 */
export async function validateStock(
  productId: string,
  requestedQuantity: number
): Promise<{ valid: boolean; available: number; message: string }> {
  try {
    const { data: product, error } = await supabase
      .from('products')
      .select('stock_quantity, name')
      .eq('id', productId)
      .single();

    if (error) {
      return {
        valid: false,
        available: 0,
        message: 'Unable to validate stock',
      };
    }

    const available = product.stock_quantity || 0;

    if (available === 0) {
      return {
        valid: false,
        available: 0,
        message: `${product.name} is out of stock`,
      };
    }

    if (requestedQuantity > available) {
      return {
        valid: false,
        available,
        message: `Only ${available} ${product.name} available`,
      };
    }

    return {
      valid: true,
      available,
      message: 'Stock sufficient',
    };
  } catch (error) {
    return {
      valid: false,
      available: 0,
      message: 'Stock validation failed',
    };
  }
}

/**
 * Batch validate stock for all products in cart
 * @param cartItems Cart items
 * @returns Validation results
 */
export async function validateCartStock(
  cartItems: Array<{ productId: string; quantity: number }>
): Promise<{
  allValid: boolean;
  results: Array<{
    productId: string;
    valid: boolean;
    available: number;
    requested: number;
    message: string;
  }>;
}> {
  const results = await Promise.all(
    cartItems.map(async (item) => {
      const validation = await validateStock(item.productId, item.quantity);
      return {
        productId: item.productId,
        valid: validation.valid,
        available: validation.available,
        requested: item.quantity,
        message: validation.message,
      };
    })
  );

  const allValid = results.every((r) => r.valid);

  return { allValid, results };
}

/**
 * Get stock status label
 * @param stockQuantity Stock quantity
 * @returns Status label and color
 */
export function getStockStatus(stockQuantity: number): {
  label: string;
  color: string;
  icon: string;
} {
  if (stockQuantity === 0) {
    return {
      label: 'Out of Stock',
      color: 'text-red-600 bg-red-50',
      icon: '🔴',
    };
  } else if (stockQuantity <= 3) {
    return {
      label: `Only ${stockQuantity} left`,
      color: 'text-orange-600 bg-orange-50',
      icon: '🟠',
    };
  } else if (stockQuantity <= 10) {
    return {
      label: 'Limited Stock',
      color: 'text-yellow-600 bg-yellow-50',
      icon: '🟡',
    };
  } else {
    return {
      label: 'In Stock',
      color: 'text-green-600 bg-green-50',
      icon: '🟢',
    };
  }
}
