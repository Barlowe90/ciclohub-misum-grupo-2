/*
 * Simulador minimo de la API de CicloHub para desarrollo local.
 * Solo se usa mientras no haya acceso al backend real: la aplicacion le habla
 * por axios exactamente igual que hablara con CicloHub (CICLOHUB_API_URL).
 *
 *   GET   /stations                 -> estaciones con bicis/huecos
 *   GET   /stations/:id             -> una estacion
 *   GET   /stations/:id/bicycles    -> bicicletas ancladas en la estacion
 *   GET   /bicycles/:id             -> una bicicleta
 *   PATCH /bicycles/:id             -> { estado, stationId }
 *
 * Los datos persisten en ciclohub-mock/data.json (se crea desde seed.json).
 * `npm run ciclohub:reset` restaura el estado inicial.
 */
const express = require("express");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.CICLOHUB_MOCK_PORT) || 3006;
const seedFile = path.join(__dirname, "seed.json");
const dataFile = path.join(__dirname, "data.json");

if (process.argv.includes("--reset") || !fs.existsSync(dataFile)) {
  fs.copyFileSync(seedFile, dataFile);
  if (process.argv.includes("--reset")) {
    console.log("CicloHub mock: datos restaurados desde seed.json");
    process.exit(0);
  }
}

const load = () => JSON.parse(fs.readFileSync(dataFile, "utf8"));
const save = (db) => fs.writeFileSync(dataFile, JSON.stringify(db, null, 2));

const docked = (db, stationId) =>
  db.bicycles.filter(
    (bike) => bike.stationId === stationId && bike.estado !== "EN_TRANSITO",
  );

const withCounts = (db, station) => {
  const bikes = docked(db, station.id);
  return {
    ...station,
    bicisAncladas: bikes.length,
    bicisDisponibles: bikes.filter((bike) => bike.estado === "DISPONIBLE")
      .length,
  };
};

const app = express();
app.use(express.json());

app.get("/stations", (_req, res) => {
  const db = load();
  res.json(db.stations.map((station) => withCounts(db, station)));
});

app.get("/stations/:id", (req, res) => {
  const db = load();
  const station = db.stations.find((item) => item.id === req.params.id);
  if (!station) return res.status(404).json({ message: "Estacion no encontrada" });
  res.json(withCounts(db, station));
});

app.get("/stations/:id/bicycles", (req, res) => {
  const db = load();
  if (!db.stations.some((item) => item.id === req.params.id)) {
    return res.status(404).json({ message: "Estacion no encontrada" });
  }
  res.json(docked(db, req.params.id));
});

app.get("/bicycles/:id", (req, res) => {
  const bike = load().bicycles.find((item) => item.id === req.params.id);
  if (!bike) return res.status(404).json({ message: "Bicicleta no encontrada" });
  res.json(bike);
});

app.patch("/bicycles/:id", (req, res) => {
  const db = load();
  const bike = db.bicycles.find((item) => item.id === req.params.id);
  if (!bike) return res.status(404).json({ message: "Bicicleta no encontrada" });

  const { estado, stationId } = req.body ?? {};
  if (estado === "EN_TRANSITO" && bike.estado !== "DISPONIBLE") {
    return res.status(409).json({ message: "La bicicleta no esta disponible" });
  }
  if (stationId) {
    const station = db.stations.find((item) => item.id === String(stationId));
    if (!station) {
      return res.status(400).json({ message: "Estacion de destino inexistente" });
    }
    if (docked(db, station.id).length >= station.capacidad) {
      return res.status(409).json({ message: "La estacion no tiene huecos libres" });
    }
  }
  if (estado !== undefined) bike.estado = String(estado);
  if (stationId !== undefined) bike.stationId = stationId === null ? null : String(stationId);
  save(db);
  res.json(bike);
});

app.listen(PORT, () => {
  console.log(`CicloHub mock escuchando en http://localhost:${PORT}`);
});
