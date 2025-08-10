// Charge le JSON
d3.json("radarJson.json").then(radarData => {

  // ----- PARAMÈTRES ----
  const radius = 250;
  const margin = 120;
  const width = 2 * radius + margin * 2;
  const height = 2 * radius + margin * 2;
  const center = [width / 2, height / 2];
  const labelPadding = 20;
  const circleScale = 3.7; // <<<< Ajuste ici la taille des valueCircles

  // ----- DÉCENNIES UNIQUES -----
  const allDecades = Array.from(
    new Set(radarData.flatMap(e => e.cercles.map(c => c.decennie)))
  ).sort((a, b) => +a - +b);
  const decadesCount = allDecades.length;
  const minR = 40, maxR = radius;
  const rScaleDecades = d3.scaleLinear()
    .domain([0, decadesCount - 1])
    .range([minR, maxR]);

  // ----- SVG -----
  const svg = d3.select("body")
    .append("svg")
    .attr("width", width)
    .attr("height", height)
   // .style("background", "#1a1b1bff");

  // ----- Cercles concentriques de décennies -----
  const decadesGroup = svg.append("g")
    .attr("class", "decades-group")
    .attr("transform", `translate(${center[0]},${center[1]})`);

  decadesGroup.selectAll("circle.decade-circle")
    .data(allDecades)
    .join("circle")
      .attr("class", "decade-circle")
      .attr("r", (d, i) => rScaleDecades(i))
      .attr("fill", "none")
      .attr("stroke", "rgba(247,246,228,0.3)")
      .attr("stroke-dasharray", "2,2");

  decadesGroup.selectAll("text.decade-label")
    .data(allDecades)
    .join("text")
      .attr("class", "decade-label")
      .attr("y", (d, i) => -rScaleDecades(i))
      .attr("dy", "-5px")
      .attr("text-anchor", "middle")
      .attr("font-size", "10px")
      .attr("fill", "#f7f6e4")
      .text(d => d);

  // ----- Rayons (axes) -----
  const labels = radarData.map(d => d.nomEspece);
  const n = labels.length;
  svg.append("g")
    .selectAll("line.rayon")
    .data(d3.range(n))
    .join("line")
      .attr("class", "rayon")
      .attr("x1", center[0])
      .attr("y1", center[1])
      .attr("x2", (d, i) =>
        center[0] + radius * Math.cos((2 * Math.PI * i) / n - Math.PI / 2))
      .attr("y2", (d, i) =>
        center[1] + radius * Math.sin((2 * Math.PI * i) / n - Math.PI / 2))
      .attr("stroke", "rgba(247,246,228,0.18)");

  // ----- Extraction valueCircles + ajout nomEspece -----
  // (pour filtrer au survol)
  const valueCircles = radarData.flatMap(e =>
    e.cercles.map(c => ({ ...c, nomEspece: e.nomEspece }))
  );

  // ----- Cercles de valeur -----
  svg.append("g")
    .attr("class", "value-circles")
    .selectAll("circle")
    .data(valueCircles)
    .join("circle")
      .attr("cx", d => d.x)
      .attr("cy", d => d.y)
      .attr("r", d => d.r * circleScale)
      .attr("fill", d => d.couleur)
      .attr("stroke", "#fff")
      .attr("stroke-width", 0.2)
      .attr("opacity", 0.8)
      // Interaction sur les cercles :
      .on("mouseover", (event, d) => highlightEspece(d.nomEspece))
      .on("mouseleave", resetOpacity);

  // ----- Labels d'espèces -----
  svg.append("g")
    .attr("class", "radar-labels")
    .selectAll("text")
    .data(radarData)
    .join("text")
      .attr("class", "radar-label")
      .attr("font-size", "0.86em")
      .style("cursor", "pointer")  
      .attr("fill", "#f7f6e4")
      .attr("alignment-baseline", "middle")
      .attr("transform", (d, i) => {
        const angleRad = (2 * Math.PI * i) / n - Math.PI / 2;
        const angleDeg = (360 * i) / n - 90;
        const x = center[0] + (radius + labelPadding) * Math.cos(angleRad);
        const y = center[1] + (radius + labelPadding) * Math.sin(angleRad);
        const rotation = (angleDeg > 90 && angleDeg < 270) ? angleDeg + 180 : angleDeg;
        return `translate(${x},${y}) rotate(${rotation})`;
      })
      .attr("text-anchor", (d, i) => {
        const angleDeg = (360 * i) / n - 90;
        return angleDeg > 90 && angleDeg < 270 ? "end" : "start";
      })
      .text(d => d.nomEspece)
      .on("mouseover", (event, d) => highlightEspece(d.nomEspece))
      .on("mouseleave", resetOpacity);

  // ----- Tooltip info-bulle -----
  const tooltip = d3.select("body").append("div")
    .style("position", "fixed")
    .style("pointer-events", "none")
    .style("background", "#f7f6e4")
    .style("color", "#012225")
    .style("padding", "7px 12px")
    .style("border-radius", "6px")
    .style("font-size", "14px")
    .style("box-shadow", "0 2px 10px rgba(0,0,0,0.17)")
    .style("display", "none");

  svg.select(".value-circles")
    .selectAll("circle")
    .on("mousemove", function(event, d) {
      tooltip
        .style("display", "block")
        .html(
          `<strong>${d.nomEspece}</strong><br>
          Décennie : <b>${d.decennie}s</b><br>
          Capture(s) : <b>${d.valeur} individus</b>`
        )
        .style("left", (event.clientX + 24) + "px")
        .style("top", (event.clientY + 8) + "px");
    })
    .on("mouseleave", function() {
      tooltip.style("display", "none");
    });

  // ----- Fonctions d'interaction -----
  function highlightEspece(nomEspece) {
    // Met en avant tous les valueCircles de cette espèce, baisse les autres
    svg.selectAll(".value-circles circle")
      .attr("opacity", d => d.nomEspece === nomEspece ? 0.8 : 0.2);

    // Label de l'espèce en gras et jaune
    svg.selectAll(".radar-label")
      .attr("font-weight", d => d.nomEspece === nomEspece ? "bold" : "normal")
      .attr("fill", d => d.nomEspece === nomEspece ? "#ffd700" : "#f7f6e4");
  }

  function resetOpacity() {
    svg.selectAll(".value-circles circle")
      .attr("opacity", 0.8);
    svg.selectAll(".radar-label")
      .attr("font-weight", "normal")
      .attr("fill", "#f7f6e4");
  }

});

