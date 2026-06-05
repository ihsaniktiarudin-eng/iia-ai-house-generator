import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import PDFDocument from "pdfkit";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function estimate(input){
  let area = 900 + (input.bedroom * 180) + (input.bathroom * 65) + (input.porch * 220);
  if(input.wardrobe) area += 120;
  if(input.wet) area += 160;
  if(input.dry) area += 140;
  if(input.laundry) area += 80;
  if(String(input.concept).includes("Bungalow")) area += 120;
  area = Math.ceil(area / 50) * 50;

  const costs = {
    silver: area * 165,
    gold: area * 195,
    platinum: area * 220
  };

  let recommendedPackage = "Silver";
  if(input.finish === "Premium" || input.budget >= costs.gold) recommendedPackage = "Gold";
  if(input.finish === "Luxury" || input.budget >= costs.platinum) recommendedPackage = "Platinum";
  const chosen = recommendedPackage === "Silver" ? costs.silver : recommendedPackage === "Gold" ? costs.gold : costs.platinum;
  const budgetMatch = Math.max(0, Math.min(100, Math.round((input.budget / chosen) * 100)));

  return { builtup: area, costs, recommendedPackage, budgetMatch };
}

app.post("/api/generate-house", async (req, res) => {
  try{
    const input = req.body;
    const est = estimate(input);

    const imagePrompt = `
Create a realistic 3D architectural exterior render for a Malaysian ${input.concept}.
Requirements:
- ${input.bedroom} bedrooms, ${input.bathroom} bathrooms
- 1-storey modern bungalow, approximately ${est.builtup} square feet
- car porch for ${input.porch} car(s)
- ${input.wardrobe ? "master bedroom with walk-in wardrobe" : "standard master bedroom"}
- ${input.wet ? "wet kitchen at rear" : ""}
- ${input.dry ? "dry kitchen near dining area" : ""}
- ${input.laundry ? "laundry / utility area" : ""}
- ${input.finish} finishing
Style: premium developer brochure, clean modern facade, tropical landscape, evening warm lighting, two-car driveway, high-end construction company proposal.
No text, no watermark, no people.
`;

    const image = await openai.images.generate({
      model: "gpt-image-1",
      prompt: imagePrompt,
      size: "1536x1024"
    });

    const b64 = image.data?.[0]?.b64_json;
    const imageUrl = b64 ? `data:image/png;base64,${b64}` : null;

    const proposalText =
`Cadangan Konsep: ${input.concept}
Built-up Anggaran: ${est.builtup.toLocaleString("en-MY")} ft²
Layout: ${input.bedroom} bilik tidur, ${input.bathroom} bilik air, porch ${input.porch} kereta
Ruang Tambahan: ${input.wardrobe ? "Walk-in wardrobe, " : ""}${input.wet ? "Dapur basah, " : ""}${input.dry ? "Dapur kering, " : ""}${input.laundry ? "Laundry/utility" : ""}
Kemasan: ${input.finish}
Pakej Disyorkan: ${est.recommendedPackage}
Anggaran Kos Gold: RM${est.costs.gold.toLocaleString("en-MY")}

Nota: Anggaran ini adalah cadangan awal dan tertakluk kepada lawatan tapak, spesifikasi, kelulusan dan sebutharga rasmi.`;

    const whatsappText =
`Assalamualaikum IIA. Saya berminat dengan cadangan rumah AI.
Nama: ${input.name || "-"}
Telefon: ${input.phone || "-"}
Konsep: ${input.concept}
Bilik: ${input.bedroom}
Bilik Air: ${input.bathroom}
Porch: ${input.porch}
Built-up Cadangan: ${est.builtup} ft²
Pakej: ${est.recommendedPackage}
Anggaran Gold: RM${est.costs.gold.toLocaleString("en-MY")}`;

    res.json({
      input,
      ...est,
      imageUrl,
      proposalText,
      whatsappText
    });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: err.message || "Server error" });
  }
});

app.post("/api/proposal-pdf", async (req, res) => {
  try{
    const data = req.body;
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=IIA_AI_House_Proposal.pdf");
    doc.pipe(res);

    doc.fontSize(20).text("IIA GLOBAL ENGINEERING (M) SDN. BHD.", { align: "center" });
    doc.moveDown(0.5);
    doc.fontSize(16).text("AI House Recommendation Proposal", { align: "center" });
    doc.moveDown();

    doc.fontSize(12).text(data.proposalText || "Proposal details unavailable.");
    doc.moveDown();

    if(data.costs){
      doc.fontSize(14).text("Anggaran Kos Pakej", { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Silver: RM${data.costs.silver.toLocaleString("en-MY")}`);
      doc.text(`Gold: RM${data.costs.gold.toLocaleString("en-MY")}`);
      doc.text(`Platinum: RM${data.costs.platinum.toLocaleString("en-MY")}`);
    }

    doc.moveDown();
    doc.fontSize(11).text("Nota: Ini adalah proposal awal. Harga rasmi tertakluk kepada lawatan tapak, spesifikasi, lukisan dan sebutharga akhir.");
    doc.moveDown();
    doc.text("Contact: 016-4894908 | ihsan.iktiarudin@iiaglobalengineering.my | iiaglobalengineering.my");

    doc.end();
  }catch(err){
    res.status(500).json({ error: err.message || "PDF error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`IIA AI House Generator running on port ${PORT}`));
