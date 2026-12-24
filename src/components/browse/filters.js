// MangaDex tag ids
export const GENRES = {
  action: "391b0423-d847-456f-aff0-8b0cfc03066b",
  romance: "423e2eae-a7a2-4a8b-ac03-a8351462d71d",
  fantasy: "cdc58593-87dd-415e-bbc0-2ec27bf404cc",
  comedy: "4d32cc48-9f00-4cca-9b5a-a839f0764984",
  isekai: "ace04997-f6bd-436e-b261-779182193d3d",
  drama: "b9af3a63-f058-46de-a9a0-e0c13906197a",
  schoolLife: "caaa44eb-cd40-4177-b930-79d3ef2afe87",
  sliceOfLife: "e5301a23-ebd9-49dd-a0cb-2add944c7fe9",
  horror: "cdad7e68-1419-41dd-bdce-27753074a640",
  mystery: "ee968100-4191-4968-93d3-f82d72be7e46",
  sciFi: "256c8bd9-4904-4360-bf4f-508a76d67183",
  sports: "69964a64-2f90-4d33-beeb-f3ed2875eb4c",
  boysLove: "5920b825-4181-4a17-beeb-9918b0ff7a30",
  girlsLove: "a3c67850-4684-404e-9b7f-c69850ee5da6",
};

export const SORTS = {
  latest: { updatedAt: "desc" },
  popular: { followedCount: "desc" },
  topRated: { rating: "desc" },
  newest: { createdAt: "desc" },
};
