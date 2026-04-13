import type { CarrierSettings, ShippingQuoteRequest, ShippingQuote } from "@/emdash-shop/types";

export interface CarrierAdapter {
  name: string;
  quote(input: ShippingQuoteRequest): Promise<ShippingQuote[]>;
}

class AusPostCarrier implements CarrierAdapter {
  name = "auspost";
  constructor(private readonly settings: CarrierSettings) {}

  async quote(input: ShippingQuoteRequest): Promise<ShippingQuote[]> {
    if (!this.settings.enabled) return [];
    const fallback = this.settings.fallbackRateCents ?? 1200;

    if (!this.settings.apiKey || !this.settings.originPostcode || input.destinationCountry.toUpperCase() !== "AU") {
      return [
        {
          carrier: "auspost",
          serviceCode: "AUS_FALLBACK",
          serviceName: "Australia Post Standard",
          amountCents: fallback,
          etaDays: "3-6",
        },
      ];
    }

    const serviceCodes = [
      ["AUS_PARCEL_REGULAR", "Australia Post Regular", "3-6"],
      ["AUS_PARCEL_EXPRESS", "Australia Post Express", "1-3"],
    ] as const;

    const quotes: ShippingQuote[] = [];

    for (const [serviceCode, serviceName, etaDays] of serviceCodes) {
      const url = new URL("https://digitalapi.auspost.com.au/postage/parcel/domestic/calculate.json");
      url.searchParams.set("from_postcode", this.settings.originPostcode);
      url.searchParams.set("to_postcode", input.destinationPostcode);
      url.searchParams.set("length", "20");
      url.searchParams.set("width", "20");
      url.searchParams.set("height", "10");
      url.searchParams.set("weight", (input.cartWeightGrams / 1000).toFixed(3));
      url.searchParams.set("service_code", serviceCode);

      try {
        const response = await fetch(url.toString(), {
          method: "GET",
          headers: {
            "AUTH-KEY": this.settings.apiKey,
          },
        });

        if (!response.ok) continue;
        const data = (await response.json()) as {
          postage_result?: { total_cost?: number };
        };

        if (typeof data.postage_result?.total_cost === "number") {
          quotes.push({
            carrier: "auspost",
            serviceCode,
            serviceName,
            amountCents: Math.round(data.postage_result.total_cost * 100),
            etaDays,
          });
        }
      } catch {
        continue;
      }
    }

    if (!quotes.length) {
      quotes.push({
        carrier: "auspost",
        serviceCode: "AUS_FALLBACK",
        serviceName: "Australia Post Standard",
        amountCents: fallback,
        etaDays: "3-6",
      });
    }

    return quotes;
  }
}

class GenericCarrier implements CarrierAdapter {
  name = "generic";
  constructor(private readonly settings: CarrierSettings) {}

  async quote(input: ShippingQuoteRequest): Promise<ShippingQuote[]> {
    if (!this.settings.enabled) return [];

    const fallback = this.settings.fallbackRateCents ?? 1500;
    if (!this.settings.endpoint) {
      return [
        {
          carrier: "generic",
          serviceCode: "GENERIC_STD",
          serviceName: "Standard Delivery",
          amountCents: fallback,
          etaDays: "2-7",
        },
      ];
    }

    try {
      const response = await fetch(this.settings.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(this.settings.apiKey ? { Authorization: `Bearer ${this.settings.apiKey}` } : {}),
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) throw new Error("carrier call failed");

      const body = (await response.json()) as {
        quotes?: Array<{ code: string; name: string; amountCents: number; etaDays?: string }>;
      };

      const quotes = (body.quotes ?? []).map((q) => ({
        carrier: "generic",
        serviceCode: q.code,
        serviceName: q.name,
        amountCents: q.amountCents,
        etaDays: q.etaDays,
      }));

      return quotes.length
        ? quotes
        : [
            {
              carrier: "generic",
              serviceCode: "GENERIC_STD",
              serviceName: "Standard Delivery",
              amountCents: fallback,
              etaDays: "2-7",
            },
          ];
    } catch {
      return [
        {
          carrier: "generic",
          serviceCode: "GENERIC_STD",
          serviceName: "Standard Delivery",
          amountCents: fallback,
          etaDays: "2-7",
        },
      ];
    }
  }
}

export function getCarrierAdapters(carriers: CarrierSettings[]): CarrierAdapter[] {
  const adapters: CarrierAdapter[] = [];
  for (const carrier of carriers) {
    if (carrier.adapterName === "auspost") adapters.push(new AusPostCarrier(carrier));
    if (carrier.adapterName === "generic") adapters.push(new GenericCarrier(carrier));
  }
  return adapters;
}
