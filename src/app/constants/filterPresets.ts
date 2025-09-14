import type { ProductQuery } from '../types/query-engine/product';
import type { FilterRule } from '../types/ui';

export interface FilterPreset {
  id: string;
  name: string;
  description: string;
  filter: ProductQuery['filter'];
  rules: FilterRule[];
  searchSku?: string;
  columns?: string[];
  columnMetadata?: Record<string, { name: string; type: string }>;
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'apple-products',
    name: 'Apple Products',
    description: 'All Apple brand products',
    filter: {
      attributes: {
        brand: { $eq: 'Apple' },
      },
    },
    rules: [{ key: 'brand', operator: '$eq', value: 'Apple' }],
    columns: ['name', 'brand', '_basicInfoProductCategoryL1', '_basicInfoProcessor'],
    columnMetadata: {
      name: { name: 'Product Name', type: 'string' },
      brand: { name: 'Brand', type: 'string' },
      _basicInfoProductCategoryL1: { name: 'Product Category L1', type: 'string' },
      _basicInfoProcessor: { name: 'Processor', type: 'string' },
    },
  },
  {
    id: 'xiangpiaopiao-drinks',
    name: 'XiangPiaoPiao Products',
    description: 'Popular XiangPiaoPiao beverage products',
    filter: {
      attributes: {
        brand: { $regex: 'xiangpiaopiao|XiangPiaoPiao|xiang piao piao' },
      },
    },
    rules: [
      { key: 'brand', operator: '$regex', value: 'xiangpiaopiao|XiangPiaoPiao|xiang piao piao' },
    ],
    columns: ['name', 'brand', '_basicInfoProductCategoryL1'],
    columnMetadata: {
      name: { name: 'Product Name', type: 'string' },
      brand: { name: 'Brand', type: 'string' },
      _basicInfoProductCategoryL1: { name: 'Product Category L1', type: 'string' },
    },
  },
  {
    id: 'electronics',
    name: 'Electronics',
    description: 'All electronics category products',
    filter: {
      attributes: {
        _basicInfoProductCategoryL1: { $eq: 'Electronics' },
      },
    },
    rules: [{ key: '_basicInfoProductCategoryL1', operator: '$eq', value: 'Electronics' }],
    columns: ['name', 'brand', '_basicInfoProductCategoryL2', '_basicInfoProcessor'],
    columnMetadata: {
      name: { name: 'Product Name', type: 'string' },
      brand: { name: 'Brand', type: 'string' },
      _basicInfoProductCategoryL2: { name: 'Product Category L2', type: 'string' },
      _basicInfoProcessor: { name: 'Processor', type: 'string' },
    },
  },
  {
    id: 'food-beverages',
    name: 'Food & Beverages',
    description: 'Food and beverage category products',
    filter: {
      attributes: {
        _basicInfoProductCategoryL1: { $in: ['Food', 'Beverages', 'Food & Beverages'] },
      },
    },
    rules: [
      {
        key: '_basicInfoProductCategoryL1',
        operator: '$in',
        value: 'Food,Beverages,Food & Beverages',
      },
    ],
    columns: ['name', 'brand', '_basicInfoProductCategoryL1'],
    columnMetadata: {
      name: { name: 'Product Name', type: 'string' },
      brand: { name: 'Brand', type: 'string' },
      _basicInfoProductCategoryL1: { name: 'Product Category L1', type: 'string' },
    },
  },
  {
    id: 'luxury-brands',
    name: 'Luxury Brands',
    description: 'Products from luxury brands like Gucci',
    filter: {
      attributes: {
        brand: { $in: ['Gucci', 'gucci', 'Prada', 'prada', 'Jo Malone London', 'La Prairie'] },
      },
    },
    rules: [
      {
        key: 'brand',
        operator: '$in',
        value: 'Gucci,gucci,Prada,prada,Jo Malone London,La Prairie',
      },
    ],
    columns: ['name', 'brand', '_basicInfoProductCategoryL1'],
    columnMetadata: {
      name: { name: 'Product Name', type: 'string' },
      brand: { name: 'Brand', type: 'string' },
      _basicInfoProductCategoryL1: { name: 'Product Category L1', type: 'string' },
    },
  },
];
