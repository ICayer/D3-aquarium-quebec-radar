// Charge le JSON

d3.json("radarJson.json").then((radarData) => {
  const radius = 250;
  const margin = 120;
  const width = 2 * radius + margin * 2;
  const height = 2 * radius + margin * 2;
  const center = [width / 2, height / 2];
  const labelPadding = 20;
  const circleScale = 3.7;
  const legendHeight = 120;

  // Décennies uniques
  const alldecennies = Array.from(
    new Set(radarData.flatMap((e) => e.cercles.map((c) => c.decennie)))
  ).sort((a, b) => +a - +b);

  const decenniesCount = alldecennies.length;
  const minR = 40,
    maxR = radius;
  const rScaledecennies = d3
    .scaleLinear()
    .domain([0, decenniesCount - 1])
    .range([minR, maxR]);

  // Créer un seul SVG dans le wrapper
  const svg = d3
    .select("#wrapper")
    .append("svg")
    .attr("width", width)
    .attr("height", height + legendHeight);

  // Cercles concentriques de décennies
  const decenniesGroup = svg
    .append("g")
    .attr("class", "decennies-group")
    .attr("transform", `translate(${center[0]},${center[1]})`);

  decenniesGroup
    .selectAll("circle.decennie-circle")
    .data(alldecennies)
    .join("circle")
    .attr("class", "decennie-circle")
    .attr("r", (d, i) => rScaledecennies(i))
    .attr("fill", "none")
    .attr("stroke", "rgba(247,246,228,0.3)")
    .attr("stroke-dasharray", "2,2");

  decenniesGroup
    .selectAll("text.decennie-label")
    .data(alldecennies)
    .join("text")
    .attr("class", "decennie-label")
    .attr("y", (d, i) => -rScaledecennies(i))
    .attr("dy", "-5px")
    .attr("text-anchor", "middle")
    .attr("font-size", "10px")
    .attr("fill", "#f7f6e4")
    .text((d) => d);

  // Rayons (axes)
  const labels = radarData.map((d) => d.nomEspece);
  const n = labels.length;
  svg
    .append("g")
    .selectAll("line.rayon")
    .data(d3.range(n))
    .join("line")
    .attr("class", "rayon")
    .attr("x1", center[0])
    .attr("y1", center[1])
    .attr(
      "x2",
      (d, i) =>
        center[0] + radius * Math.cos((2 * Math.PI * i) / n - Math.PI / 2)
    )
    .attr(
      "y2",
      (d, i) =>
        center[1] + radius * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)
    )
    .attr("stroke", "rgba(247,246,228,0.18)");

  // Extraction valueCircles + ajout nomEspece
  const valueCircles = radarData.flatMap((e) =>
    e.cercles.map((c) => ({ ...c, nomEspece: e.nomEspece }))
  );

  // Cercles de valeur (triés pour afficher les petits devant)
  svg
    .append("g")
    .attr("class", "value-circles")
    .selectAll("circle")
    .data(valueCircles.sort((a, b) => (b.r * circleScale) - (a.r * circleScale))) // tri croissant par rayon
    .join("circle")
    .attr("cx", (d) => d.x)
    .attr("cy", (d) => d.y)
    .attr("r", (d) => d.r * circleScale)
    .attr("fill", (d) => d.couleur)
    .attr("stroke", "#fff")
    .attr("stroke-width", 0.2)
    .attr("opacity", 0.8)
    .on("mouseover", function (event, d) {
      d3.select(this)// remonte le cercle au premier plan
      highlightEspece(d.nomEspece);
      tooltip
        .style("display", "block")
        .html(
          `<strong>${d.nomEspece}</strong><br>
           Décennie : <b>${d.decennie}s</b><br>
           Capture(s) : <b>${d.valeur}</b>`
        )
        .style("left", event.clientX + 24 + "px")
        .style("top", event.clientY + 8 + "px");
    })
    .on("mousemove", function (event) {
      tooltip
        .style("left", event.clientX + 24 + "px")
        .style("top", event.clientY + 8 + "px");
    })
    .on("mouseleave", function () {
      resetOpacity();
      tooltip.style("display", "none");
    });

  // Labels d'espèces
  svg
    .append("g")
    .attr("class", "radar-labels")
    .selectAll("text")
    .data(radarData)
    .join("text")
    .attr("class", "radar-label")
    .attr("font-size", "0.65em")
    .style("cursor", "pointer")
    .style("font-family", "Viga")
    .attr("fill", "#f7f6e4")
    .attr("alignment-baseline", "middle")
    .attr("transform", (d, i) => {
      const angleRad = (2 * Math.PI * i) / n - Math.PI / 2;
      const angleDeg = (360 * i) / n - 90;
      const x = center[0] + (radius + labelPadding) * Math.cos(angleRad);
      const y = center[1] + (radius + labelPadding) * Math.sin(angleRad);
      const rotation =
        angleDeg > 90 && angleDeg < 270 ? angleDeg + 180 : angleDeg;
      return `translate(${x},${y}) rotate(${rotation})`;
    })
    .attr("text-anchor", (d, i) => {
      const angleDeg = (360 * i) / n - 90;
      return angleDeg > 90 && angleDeg < 270 ? "end" : "start";
    })
    .text((d) => d.nomEspece)
    .on("mouseover", (event, d) => highlightEspece(d.nomEspece))
    .on("mouseleave", resetOpacity);

  // Tooltip DOM element
  const tooltip = d3
    .select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("position", "fixed")
    .style("pointer-events", "none")
    .style("background", "#f7f6e4")
    .style("color", "#012225")
    .style("padding", "7px 12px")
    .style("border-radius", "6px")
    .style("font-size", "14px")
    .style("font-family", "Viga")
    .style("box-shadow", "0 2px 10px rgba(0,0,0,0.17)")
    .style("display", "none");

  // Fonctions d'interaction
  function highlightEspece(nomEspece) {
    svg
      .selectAll(".value-circles circle")
      .attr("opacity", (d) => (d.nomEspece === nomEspece ? 0.8 : 0.2));
    svg
      .selectAll(".radar-label")
      .attr("font-weight", (d) =>
        d.nomEspece === nomEspece ? "bold" : "normal"
      )
      .attr("fill", (d) => (d.nomEspece === nomEspece ? "#d99748" : "#f7f6e4"));
  }

  function resetOpacity() {
    svg.selectAll(".value-circles circle").attr("opacity", 0.8);
    svg
      .selectAll(".radar-label")
      .attr("font-weight", "normal")
      .attr("fill", "#f7f6e4");
  }

//Légende
// Supposons que tu as dans `radarData` ou une source un tableau des couleurs et décennies
// Si tu n'as pas, crée-le par ex. comme :

const colorsPalette = [
  "#fcfcff", "#deebf7", "#fcfcff", "#deebf7", "#fcfcff", "#fcbba1", "#fc9272", "#ef3b2c", "#67000d"
];
const legendData = alldecennies.map((decennie, i) => ({
  decennie: decennie,
  color: colorsPalette[i % colorsPalette.length]  // couleur unique par décade
}));

// Affecter couleurs pour la légende
legendData.forEach((d, i) => {
  d.color = colorsPalette[i % colorsPalette.length];
});

// Ajouter un groupe legend dans le SVG, positionné sous le graphique (par exemple à y = height + 40)
const legendGroup = svg.append("g")
  .attr("class", "legend")
  .attr("transform", `translate(50, ${height + 90})`);
// Taille des carrés
const rectSize = 15;
const padding = 10;

// Crée des groupes pour chaque item de légende
const legendItems = legendGroup.selectAll(".legend-item")
  .data(legendData)
  .join("g")
  .attr("class", "legend-item")
  .attr("transform", (d, i) => `translate(${i * (rectSize + 55)}, 0)`); // espacement horizontal, adapte 80 px selon longueur texte

// Carrés de couleur
legendItems.append("rect")
  .attr("width", rectSize)
  .attr("height", rectSize)
  .attr("fill", d => d.color)

 .on("mouseover", function(event, d) {
    svg.selectAll(".value-circles circle")
      .attr("opacity", c => c.decennie === d.decennie ? 0.9 : 0.1);
  })
  .on("mouseleave", function() {
    svg.selectAll(".value-circles circle")
      .attr("opacity", 0.8);
  });

// Texte de la décennie à droite du carré
legendItems.append("text")
  .attr("x", rectSize + 8)
  .attr("y", rectSize / 2)
  .attr("dy", "0.35em") // centrage vertical
  .attr("fill", "#f7f6e4")
  .style("font-family", "Viga, sans-serif")
  .style("font-size", "14px")
  .text(d => d.decennie + "s");



});
