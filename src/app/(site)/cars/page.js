import CarsBrowser from "@/components/cars/CarsBrowser";
import { getPublicCars } from "@/lib/public-cars";

export default async function CarsPage({
  searchParams,
}) {
  const params = await searchParams;

  let data = {
    cars: [],

    pagination: {
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };

  try {
    data = await getPublicCars(params);
  } catch (error) {
    console.error("Cars page error:", error);
  }

  return (
    <main className="min-h-screen bg-white">
      <CarsBrowser
        initialCars={data.cars}
        initialPagination={data.pagination}
        initialFilters={params}
      />
    </main>
  );
}
