export type GrocyStock = {
  id: number;
  name: string;
  product_group_id: number;
  location_id?: number | null;
  shopping_location_id?: number | null;
  available_amount: number;
  amount_aggregated: number;
  amount_opened: number;
  amount_opened_aggregated: number;
  is_aggregated_amount: boolean;
  best_before_date: string;
  barcodes: string[];
  product_barcodes: string[];
  amount_missing: number | null;
  is_partly_in_stock: boolean | null;
  default_quantity_unit_purchase: string | null;
  picture_url: string | null;
};
