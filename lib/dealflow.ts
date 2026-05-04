export type LoanType = "bank" | "private";

export type DealInputs = {
  propertyName: string;
  address?: string;
  price: number;
  down: number;
  loanType: LoanType;
  rate: number;
  years: number;
  rent: number;
  yourRent: number;
  taxes: number;
  insurance: number;
  repairs: number;
  vacancy: number;
  utilities: number;
  other: number;
};

export type DealAnalysis = DealInputs & {
  loanAmount: number;
  payment: number;
  totalExpenses: number;
  cashFlow: number;
  annualCashFlow: number;
  cashOnCash: number;
  houseHackCost: number;
  monthlySavings: number;
  houseHackScore: string;
  rating: string;
  decisionAdvice: string;
  dealScore: number;
  suggestedOffer: number;
  offerAdvice: string;
};

export type PropertyListing = {
  id?: string;
  formattedAddress?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  price?: number;
  listPrice?: number;
  lastSeenPrice?: number;
  rentEstimate?: number;
  rent?: number;
  bedrooms?: number;
  bathrooms?: number;
  squareFootage?: number;
  status?: string;
  url?: string;
  listingUrl?: string;
  sourceUrl?: string;
  imageUrl?: string;
  imgSrc?: string;
  thumbnail?: string;
  primaryPhoto?: string;
  photo?: string;
  image?: string;
  photos?: Array<string | { url?: string; href?: string; src?: string }>;
  images?: Array<string | { url?: string; href?: string; src?: string }>;
  media?: Array<string | { url?: string; href?: string; src?: string }>;
};

export function calculateLoanPayment(
  loanAmount: number,
  annualRate: number,
  years: number,
  loanType: LoanType
) {
  const monthlyRate = annualRate / 100 / 12;

  if (loanAmount <= 0) {
    return 0;
  }

  if (loanType === "private") {
    return loanAmount * monthlyRate;
  }

  const numberOfPayments = years * 12;

  if (numberOfPayments <= 0) {
    return 0;
  }

  if (monthlyRate === 0) {
    return loanAmount / numberOfPayments;
  }

  return loanAmount *
    (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) /
    (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
}

export function calculateDealScore(
  cashFlow: number,
  cashOnCash: number,
  houseHackCost: number,
  price: number,
  rent: number
) {
  let score = 0;

  if (cashFlow >= 500) score += 35;
  else if (cashFlow >= 300) score += 28;
  else if (cashFlow >= 100) score += 18;
  else if (cashFlow > 0) score += 10;

  if (cashOnCash >= 12) score += 30;
  else if (cashOnCash >= 8) score += 22;
  else if (cashOnCash >= 5) score += 14;
  else if (cashOnCash > 0) score += 6;

  if (houseHackCost <= 0) score += 20;
  else if (houseHackCost <= 500) score += 14;
  else if (houseHackCost <= 1000) score += 8;

  const rentRatio = price > 0 ? rent / price : 0;
  if (rentRatio >= 0.01) score += 15;
  else if (rentRatio >= 0.008) score += 10;
  else if (rentRatio >= 0.006) score += 5;

  return Math.min(score, 100);
}

export function estimateRent(price: number) {
  return price * 0.008;
}

export function getListingAddress(listing: PropertyListing) {
  if (listing.formattedAddress) return listing.formattedAddress;

  return [
    listing.addressLine1,
    listing.city,
    listing.state,
    listing.zipCode
  ].filter(Boolean).join(", ") || "Address unavailable";
}

export function getListingPrice(listing: PropertyListing) {
  return listing.price || listing.listPrice || listing.lastSeenPrice || 0;
}

export function getListingImage(listing: PropertyListing) {
  const directImage =
    listing.imageUrl ||
    listing.imgSrc ||
    listing.thumbnail ||
    listing.primaryPhoto ||
    listing.photo ||
    listing.image;

  if (directImage) return directImage;

  const imageArrays = [listing.photos, listing.images, listing.media].filter(Array.isArray);
  for (const images of imageArrays) {
    const firstImage = images[0];

    if (typeof firstImage === "string") return firstImage;
    if (firstImage?.url || firstImage?.href || firstImage?.src) {
      return firstImage.url || firstImage.href || firstImage.src || "";
    }
  }

  return "";
}

export function getListingUrl(listing: PropertyListing) {
  return listing.url ||
    listing.listingUrl ||
    listing.sourceUrl ||
    `https://www.google.com/search?q=${encodeURIComponent(`${getListingAddress(listing)} real estate listing`)}`;
}

export function analyzeDeal(inputs: DealInputs): DealAnalysis {
  const loanAmount = inputs.price - inputs.down;
  const payment = calculateLoanPayment(loanAmount, inputs.rate, inputs.years, inputs.loanType);
  const totalExpenses =
    payment +
    inputs.taxes +
    inputs.insurance +
    inputs.repairs +
    inputs.vacancy +
    inputs.utilities +
    inputs.other;
  const cashFlow = inputs.rent - totalExpenses;
  const annualCashFlow = cashFlow * 12;
  const cashOnCash = inputs.down > 0 ? (annualCashFlow / inputs.down) * 100 : 0;
  const houseHackCost = totalExpenses - inputs.rent;
  const monthlySavings = inputs.yourRent - houseHackCost;

  let houseHackScore = "Not a house hack yet";
  if (houseHackCost <= 0) houseHackScore = "Live for free or profit";
  else if (monthlySavings > 0) houseHackScore = "Cheaper than your current rent";
  else houseHackScore = "Not bad, but not a strong house hack";

  let rating = "Bad Deal";
  if (cashFlow >= 300 && cashOnCash >= 8) rating = "Strong Deal";
  else if (cashFlow > 0) rating = "Decent Deal";

  let decisionAdvice = "Not worth it unless major upside exists.";
  if (cashFlow > 300 && cashOnCash > 8) {
    decisionAdvice = "Strong deal. Worth pursuing immediately.";
  } else if (cashFlow > 0) {
    decisionAdvice = "Decent deal. Try negotiating price or rent.";
  }

  const dealScore = calculateDealScore(
    cashFlow,
    cashOnCash,
    houseHackCost,
    inputs.price,
    inputs.rent
  );

  let offerPercent = 0.85;
  let offerAdvice = "Lowball or pass unless there is major upside.";
  if (dealScore >= 85) {
    offerPercent = 1;
    offerAdvice = "Offer near asking, but verify rents, expenses, and repairs.";
  } else if (dealScore >= 70) {
    offerPercent = 0.95;
    offerAdvice = "Offer slightly below asking and protect your cash flow.";
  } else if (dealScore >= 50) {
    offerPercent = 0.9;
    offerAdvice = "Offer below asking. The deal needs a discount or better terms.";
  }
  if (cashFlow < 0) offerPercent -= 0.05;

  return {
    ...inputs,
    loanAmount,
    payment,
    totalExpenses,
    cashFlow,
    annualCashFlow,
    cashOnCash,
    houseHackCost,
    monthlySavings,
    houseHackScore,
    rating,
    decisionAdvice,
    dealScore,
    suggestedOffer: inputs.price * Math.max(0.5, offerPercent),
    offerAdvice
  };
}
