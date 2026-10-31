import type { Address, Product } from "./types";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
});

export const blankAddress: Address = {
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "India",
};

export const formatCurrency = (value: number) => currencyFormatter.format(value);

export const formatDate = (value?: string) =>
  value ? dateFormatter.format(new Date(value)) : "";

export const getCategoryId = (product: Product) =>
  typeof product.category === "string"
    ? product.category
    : product.category?._id || "";

export const getCategoryName = (product: Product) =>
  typeof product.category === "string"
    ? product.category || "Automation"
    : product.category?.name || "Automation";

export const stringifyList = (items?: string[]) => (items || []).join("\n");

export const stringifySpecs = (specifications?: Record<string, string>) =>
  Object.entries(specifications || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

export const parseLines = (value: string) =>
  value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);

export const parseSpecificationLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((accumulator, line) => {
      const [key, ...rest] = line.split(":");
      const parsedKey = key?.trim();
      const parsedValue = rest.join(":").trim();

      if (parsedKey && parsedValue) {
        accumulator[parsedKey] = parsedValue;
      }

      return accumulator;
    }, {});

export const mergeAddress = (address?: Partial<Address>): Address => ({
  ...blankAddress,
  ...address,
});
