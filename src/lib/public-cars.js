import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Car from "@/models/Car";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function optionalNumber(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export async function getPublicCars(searchParams = {}) {
  await connectDB();

  const page = Math.max(Number(searchParams.page) || 1, 1);
  const limit = Math.min(Math.max(Number(searchParams.limit) || 12, 1), 50);
  const filter = { status: "Available" };

  const search = searchParams.search?.trim();
  const make = searchParams.make?.trim();
  const model = searchParams.model?.trim();
  const bodyType = searchParams.bodyType?.trim();
  const fuelType = searchParams.fuelType?.trim();
  const transmission = searchParams.transmission?.trim();
  const condition = searchParams.condition?.trim();

  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [
      { make: regex },
      { model: regex },
      { description: regex },
      { stockNumber: regex },
    ];
  }
  if (make) filter.make = { $regex: `^${escapeRegex(make)}$`, $options: "i" };
  if (model) filter.model = { $regex: `^${escapeRegex(model)}$`, $options: "i" };
  if (bodyType) filter.bodyType = bodyType;
  if (fuelType) filter.fuelType = fuelType;
  if (transmission) filter.transmission = transmission;
  if (condition) filter.condition = condition;

  const minPrice = optionalNumber(searchParams.minPrice);
  const maxPrice = optionalNumber(searchParams.maxPrice);
  const minYear = optionalNumber(searchParams.minYear);
  const maxYear = optionalNumber(searchParams.maxYear);

  if (minPrice !== null || maxPrice !== null) {
    filter.price = {};
    if (minPrice !== null) filter.price.$gte = minPrice;
    if (maxPrice !== null) filter.price.$lte = maxPrice;
  }
  if (minYear !== null || maxYear !== null) {
    filter.year = {};
    if (minYear !== null) filter.year.$gte = minYear;
    if (maxYear !== null) filter.year.$lte = maxYear;
  }

  const sortOptions = {
    newest: { createdAt: -1, _id: -1 },
    "price-low": { price: 1, createdAt: -1 },
    "price-high": { price: -1, createdAt: -1 },
    "year-new": { year: -1, createdAt: -1 },
    "mileage-low": { mileage: 1, createdAt: -1 },
  };
  const sort = sortOptions[searchParams.sort] || sortOptions.newest;
  const skip = (page - 1) * limit;

  const [cars, total] = await Promise.all([
    Car.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Car.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    cars,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getPublicCar(id) {
  await connectDB();
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Car.findOne({ _id: id, status: "Available" }).lean();
}

export async function getPublicLatestCars(limit = 8, excludedId = null) {
  await connectDB();
  const filter = { status: "Available" };
  if (excludedId && mongoose.Types.ObjectId.isValid(excludedId)) {
    filter._id = { $ne: excludedId };
  }

  return Car.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();
}
