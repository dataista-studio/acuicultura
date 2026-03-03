Promise.all([
    d3.json('data/acuicultura.geojson'),
    d3.json('data/rios-lagos.geojson'),
    d3.json('data/aysen.geojson')
]).then(data => {
    const parseTime = d3.timeParse("%Y-%m-%d");
    const formatTime = d3.timeFormat("%m %Y")
    const acuicultura = {
        ...data[0],
        features: data[0].features.filter(feat => feat.properties['F_RESOLSSF'] !== null)
    };
    const riosLagos = data[1];
    const aysen = data[2];

    acuicultura.features.forEach(d => {
        d.properties.fecha = parseTime(d.properties['F_RESOLSSF'])
    })

    const width = 600;
    const height = 800;
    const padding = 20;

    const regions = [
        {
            name: 'rios-lagos',
            center: [-72.936667, -41.471667],
            json: riosLagos,
            longName: "REGIÓN DE LOS LAGOS"
        },
        {
            name:'aysen',
            center: [-72.066111, -43.57],
            json: aysen,
            longName: "REGIÓN DE AYSÉN DEL GENERAL CARLOS IBÁÑEZ DEL CAMPO"
        }
    ];

    regions.forEach(region => {
        const svg = d3.select(`#${region.name}`)
            .attr("width", width)
            .attr("height", height)
            .attr("viewbox", `0 0 ${width} ${height}`)
            .style("background-color", "#FFF");

        const projection = d3.geoMercator()
            .fitExtent([[padding, padding], [width - padding, height - padding]], region.json)

        const path = d3.geoPath().projection(projection);

        svg.selectAll(".region")
            .data(region.json.features)
            .join('path')
                .attr('class', 'region')
                .attr('d', path)
                .style("fill", 'none')
                .style('stroke', 'lightgray')
                .style('stroke-width', 1)

        const concesions = acuicultura.features
            .filter(feat => feat.properties.REGION === region.longName)
            .map(feat => ({
                properties: feat.properties,
                coordinates: path.centroid(feat.geometry)
            }));
        
        svg.selectAll(".concesion")
            .data(concesions)
            .join('circle')
                .attr('class', 'concesion')
                .attr("cx", d => d.coordinates[0])
                .attr("cy", d => d.coordinates[1])
                .attr("r", 3)
                .attr("stroke", "steelblue")
                .attr("fill", 'steelblue')
                .attr("fill-opacity", 0.1)
                .attr("stroke-opacity", 0.8)
    })

    const allDates = d3.utcMonth.every(1).range(
        ...d3.extent(acuicultura.features, d => d.properties.fecha)
    );

    let prevDate = allDates[0];
    const interval = 100;

    d3.select("#play")
        .on("click", () => {
            d3.selectAll(".concesion").attr("r", 0);

            allDates.slice(1).forEach((date, idx) => {
                setTimeout(() => {
                    d3.selectAll(".concesion")
                        .filter(d => d.properties.fecha > prevDate && d.properties.fecha <= date)
                        .transition().duration(2 * interval)
                        .attr("r", 4)

                    d3.selectAll(".concesion")
                        .filter(d => d.properties.fecha <= prevDate && d.properties.fecha > date)
                        .transition()
                        .attr("r", 0)

                    d3.select("#date").html(formatTime(date))

                    prevDate = date;
                }, idx * interval)
            })
        })
    
})