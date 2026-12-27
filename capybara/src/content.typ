// Shared content for both CVs. Short mode omits details; it never paraphrases them.
// Keep included sentences, entry titles, and link labels identical in both versions.
// Selected presentation topics are concise summaries of the full citation titles.
#import "style.typ": cv, entry, cv-list, icon, field, doi-link, citation-metrics
#import "@preview/metalogo:1.2.0": LaTeX

// The CVs share a source hash. The independent report uses its PDF hash.
// Editor previews use the stable public URLs without a generated local manifest.
#let pdf-url(name) = {
  let key = if name == "media-coverage" { "media-link-version" } else { "cv-link-version" }
  let version = sys.inputs.at(key, default: "")
  "https://breno.science/capybara/" + name + ".pdf" + if version != "" { "?v=" + version } else { "" }
}

#let money(currency, value) = {
  let parts = str(calc.round(value, digits: 2)).split(".")
  let digits = parts.first().clusters()
  let grouped = digits.enumerate().map(((i, d)) => {
    if i > 0 and calc.rem(digits.len() - i, 3) == 0 { "," + d } else { d }
  }).join()
  let amount = grouped + if parts.len() > 1 { "." + (parts.at(1) + "00").slice(0, 2) } else { "" }
  [#currency~#amount]
}

// ========================================================================
// Header and research interests
// ========================================================================

#let header(short: false) = [
#text(size: 19pt, weight: "bold")[Breno Livio Silva de Almeida]
#h(1fr)
#text(size: 9pt)[
  #if short {
    link(pdf-url("cv"))[View full academic CV ↗]
  } else {
    link(pdf-url("cv-short"))[View short CV ↗]
  }
]
#linebreak()
#text(size: 10.5pt)[Computational biology, biological sequence representation, and machine learning]
#linebreak()
#field("envelope", url: "mailto:breno@breno.science", alt: "Email")[breno\@breno.science] #h(0.8em)
#field("location-arrow", alt: "Location")[São Carlos, Brazil] #h(0.8em)
#field("mobile", alt: "Phone")[+55 11 96839 2259]
#linebreak()
#field("globe", url: "https://breno.science/", alt: "Website")[Website (breno.science)] #h(0.7em)
#field("map", url: "https://breno.science/road/?order=oldest", alt: "Map")[Interactive map of my academic journey]
#linebreak()
#field("graduation-cap", url: "https://scholar.google.com/citations?user=g0zZ_U4AAAAJ", alt: "Google Scholar")[Google Scholar] #h(0.7em)
#field("orcid", url: "https://orcid.org/0000-0002-2041-9170", alt: "ORCID")[0000-0002-2041-9170] #h(0.7em)
#field("github", url: "https://github.com/brenoslivio", alt: "GitHub")[GitHub] #h(0.7em)
#field("linkedin", url: "https://www.linkedin.com/in/brenoslivio/", alt: "LinkedIn")[LinkedIn]

#if not short [
  *Research interests:* Biological sequence representation and functional inference in microbial ecology, with a focus on handcrafted descriptors, foundation models and automated machine learning for sequence classification and annotation, complemented by metagenomic metadata curation.

  *Media coverage:* My research has been mentioned in 98 publications across 82 Brazilian media outlets and institutional channels, including CNN Brasil and Jornal da USP. #link(pdf-url("media-coverage"))[View coverage (PDF) ↗]
]
]


// ========================================================================
// Education
// ========================================================================

#let supervisor(name, orcid) = [#name~#link("https://orcid.org/" + orcid, icon("orcid", alt: "ORCID: " + orcid))]
#let andre = supervisor("André C. P. L. F. de Carvalho", "0000-0002-4765-6459")
#let peter = supervisor("Peter F. Stadler", "0000-0002-5016-5191")

#let education(short: false) = [
#let cv-list = if short {
  (..items) => items.pos().join(linebreak())
} else { cv-list }
#let entry = entry.with(compact: short)
= Education
#entry([2024 – Present], title: [*PhD in Computer Science, University of São Paulo / Leipzig University*])[
  #linebreak()
  *Double-degree programme*
  #if short { linebreak() }
  #cv-list(
    [Investigating the limits of biological sequence representation by comparing handcrafted descriptors with representations learned by foundation models. Applying automated machine learning to sequence classification and functional annotation, using data from over 23,000 high-quality metagenome-assembled genomes. Work also includes metagenomic metadata curation and submission to public archives.],
    [*Thesis:* Decoding the Language of Life: Towards the Limits of Biological Sequence Representation.],
    [*Supervisors:* #andre and #peter.],
  )
]
#if short { v(0.3em) }
#entry([2020 – 2024], title: [*BSc in Computer Science, with specialisations in Data Engineering and Data Science, University of São Paulo*])[
  #linebreak()
  *Five-year programme*, GPA: 9.4/10, rank: 7/116
  #linebreak()
  Research-intensive final year with 600 hours of thesis work.
  Accelerated completion through credit transfer from prior Computer Engineering coursework.
  #if short { linebreak() }
  #cv-list(
    [*Thesis:* BioDeepFuse: A Hybrid Deep Learning Approach with Handcrafted Features for Non-coding RNA Classification. #doi-link("https://doi.org/10.1080/15476286.2024.2329451").
      #if not short [
        #linebreak()
        Research conducted with UFZ, supported by the São Paulo Research Foundation (FAPESP).
      ]],
    [*Supervisor:* #andre.],
  )
]
]


// ========================================================================
// International collaborations
// ========================================================================

#let collaborations() = [
= International Collaborations
#text(size: 9pt, fill: rgb("555555"))[Dates indicate my participation; budgets refer to projects or institutions, not individual awards.]

#entry[2024 – Present][
  *#link("https://autoaipandemics.icmc.usp.br/")[AutoAI-Pandemics].*
  AI4PEP collaboration across Brazil, Germany, Canada, and the UK developing accessible AI for epidemic preparedness and biological-data analysis.
  *#money("CAD", 362500) awarded in 2023* for four years, supported by IDRC and UK International Development.
  I contribute to BioAutoML-FAST and co-authored the paper on Dominique.
  #link("https://ai4pep.org/brazil/")[AI4PEP Brazil hub], #link("https://agencia.fapesp.br/projeto-propoe-criar-plataforma-baseada-em-inteligencia-artificial-para-ajudar-no-combate-a-epidemias/44935")[Funding announcement].
]
#entry[2024 – Present][
  *#link("https://nfdi4microbiota.de/")[NFDI4Microbiota].*
  German consortium providing FAIR microbial data, analysis tools, and training.
  Initial DFG funding: *approximately #money("EUR", 3000000) annually for five years from October 2021*, including *approximately #money("EUR", 1000000) for UFZ* over that period.
  I contribute to microbial genome and metadata deposition and workshop teaching.
  #link("https://www.ufz.de/index.php?en=36336&webc_pm=50/2021")[Funding and UFZ role], #link("https://gepris.dfg.de/project/460129525")[DFG project record].
]
#entry[2025 – Present][
  *#link("https://www.ufz.de/index.php?en=102369")[AI MareExplore].*
  Helmholtz Innovation Pool project (2025–2027), led by GEOMAR with UFZ, Forschungszentrum Jülich, and GFZ, using AI to discover marine microbial enzymes for plastic degradation and carbon capture.
  I contribute protein-language-model approaches for microbial protein annotation.
  #link("https://www.geomar.de/en/research/ongoing-projects/project-details/prj/376660?cHash=87327bc2071186ed874d7d56c68e4400")[Funder, dates, and partners], #link("https://www.geomar.de/en/news/article/mit-kuenstlicher-intelligenz-neue-marine-enzyme-aufspueren")[Project announcement].
]
]


// ========================================================================
// Employment history
// ========================================================================

#let experience(short: false) = [
#let cv-list = cv-list.with(compact: short)
#let entry = entry.with(compact: short, compact-gap: 0.6em)
= Employment History
#entry([07.2025 – 06.2026], title: [*Research Assistant, Helmholtz Centre for Environmental Research (UFZ).*])[
  #if not short [Microbial Data Science group, Department of Computational Biology and Chemistry.]
  #cv-list(
      [Co-developed a new machine-learning approach to classify data types across millions of runs from the Sequence Read Archive (SRA) within #link("https://helmholtz-metadaten.de/inf-projects/ereemid")[EReMiD].],
      [Standardised metagenomic metadata across related research projects and contributed to the development of teaching materials.],
  )
]
#entry([07.2022 – 09.2022], title: [*Research Intern, Big Data Biology Lab, Fudan University.*])[

  #if not short [
    Research internship in Prof. Luis Pedro Coelho's group, contributing to the Global Microbial Small ORFs Catalog (GMSC).
  ]
  #cv-list(
      [Developed a rarefaction workflow for nearly one billion unique small open reading frames (smORFs) across 63,402 samples.],
      ..if short { () } else { ([Compared smORF richness and sampling saturation across habitats, identifying undersampled soil-associated diversity.],) },
      [Contributed to _A catalog of small proteins from the global microbiome_ (_Nature Communications_, 2024). #link("https://www.big-data-biology.org/blog/2022/09/29/smorfs_rarefaction/")[Lab blog post], #doi-link("https://doi.org/10.1038/s41467-024-51894-6", label: [Paper]).],
  )

]
]


// ========================================================================
// Research funding and fellowships
// ========================================================================

// Original-currency amounts are retained from the supplied CV. Public grant
// records establish the award/project; they do not necessarily publish its value.
#let eur-rates = (BRL: 0.17, USD: 0.85, EUR: 1)
// Include HIDA's estimated training value. TechShift has no stated amount.
#let awards = (
  (year: [2026], title: [Certified Carpentries Instructor, HIDA Sponsorship], currency: "USD", amount: 1600,
    detail: ([Selected for one of *15 instructor training places sponsored annually by HIDA* for Helmholtz researchers.], [The programme prepares researchers to teach practical computing and data-science workshops using evidence-based instruction, supporting reproducibility and open science.]), selected-sentence: 0,
    links: (("HIDA programme and selection details", "https://www.helmholtz-hida.de/en/training/data-science-instructor-certification/"), ("Carpentries instructor directory", "https://carpentries.org/community/instructors/")), selected: true),
  (year: [2026], title: [ISME Scholar Mobility Fund], currency: "EUR", amount: 2300,
    detail: ([Awarded by the International Society for Microbial Ecology for a research visit to UFZ, Leipzig, in July 2026.], [The programme supports international research and training visits by graduate students and postdoctoral researchers to advance microbial ecology and collaboration with host laboratories.]), selected-sentence: 0,
    links: (("Programme", "https://isme-microbes.org/public/scholar-fund/"), ("USP visit report", "https://www.icmc.usp.br/noticias/7687-projeto-premiado-do-icmc-avanca-e-amplia-uso-de-inteligencia-artificial-em-estudos-de-dna-rna-e-proteinas")), selected: true),
  (year: [2025], title: [Google PhD Fellowship in Health Research], currency: "USD", amount: 30000,
    detail: ([International fellowship recognising outstanding doctoral research in computing and related fields, with #money("USD", 15000) annually for two years and mentorship from a Google researcher.], [*Selected among 15 fellows in Latin America in 2025, including eight from Brazil.*]), selected-sentence: 1,
    links: (("Recipients", "https://research.google/programs-and-events/phd-fellowship/recipients/?filtertab=2025"), ("USP award report", "https://icmc.usp.br/noticias/7263-google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa")), selected: true),
  (year: [2024], title: [FAPESP Doctoral Scholarship], currency: "BRL", amount: 453168,
    detail: [_Decoding the language of life: Towards protein classification and design through large language models_. São Paulo Research Foundation (FAPESP); competitive, peer-reviewed; grant \#2024/10958-1.],
    links: (("FAPESP grant record", "https://bv.fapesp.br/en/bolsas/221592/"),), selected: true),
  (year: [2024], title: [FAPESP Technical Training Scholarship], currency: "BRL", amount: 10553.20,
    detail: [_Democratization of machine learning in life sciences and annotation of protein families_. Grant \#2024/03304-5.],
    links: (("FAPESP grant record", "https://bv.fapesp.br/en/bolsas/216410/"),), selected: false),
  (year: [2024], title: [Prototypes for Humanity Travel Grant], currency: "USD", amount: 760,
    detail: [Travel support to present BioAutoML at Prototypes for Humanity in Dubai, November 2024. The project was selected for an international showcase of university innovations addressing social and environmental challenges, providing an opportunity to present accessible machine-learning tools for life-science research.],
    links: (("Selected project", "https://www.prototypesforhumanity.com/prototypes/bioautoml"),), selected: false),
  (year: [2023], title: [FAPESP Scientific Initiation Scholarship], currency: "BRL", amount: 7920.99,
    detail: [_Machine learning applied to multiomics analysis for exploration of microbial communities_. Competitive, peer-reviewed; grant \#2023/00264-0.],
    links: (("FAPESP grant record", "https://bv.fapesp.br/en/bolsas/208213/"),), selected: false),
  (year: [2023], title: [CNPq Scientific Initiation Scholarship], currency: "BRL", amount: 1500,
    detail: [_Automated machine learning for life sciences_. National Council for Scientific and Technological Development (CNPq); grant \#101243/2023-5.],
    links: (("CNPq scholarship category", "https://www.gov.br/cnpq/pt-br/acesso-a-informacao/bolsas-e-auxilios/copy_of_modalidades/bolsas-modalidades"),), selected: false),
  (year: [2021 – 2022], title: [FAPESP Scientific Initiation Scholarship], currency: "BRL", amount: 7652.70,
    detail: [_Classification and analysis of bacterial non-coding RNA sequences using machine-learning techniques_. Competitive, peer-reviewed; grant \#2021/08561-8.],
    links: (("FAPESP grant record", "https://bv.fapesp.br/en/bolsas/198279/"),), selected: false),
)
#let eur-total = awards.map(a => a.amount * eur-rates.at(a.currency)).sum()
#let funding(short: false) = [
#let entry = entry.with(compact: short)
#let total = strong(money("EUR", calc.round(eur-total)))
#let rates = [BRL~1 = #money("EUR", eur-rates.BRL), USD~1 = #money("EUR", eur-rates.USD)]
= #if short [Selected Research Funding and Fellowships] else [Research Funding and Fellowships]
#if short [
  Total funding is approximately #total, including the estimated value of HIDA instructor training.
  See the #link(pdf-url("cv"))[full academic CV] for all funding entries.
] else [
  I was awarded approximately #total in competitive fellowships, research scholarships, mobility and travel grants, and sponsored training across the full award periods.
]

#for a in awards.filter(a => not short or a.selected) {
  entry(a.year, title: [#strong(a.title) (#money(a.currency, a.amount)).])[
    #if type(a.detail) == array {
      if short { a.detail.at(a.selected-sentence) } else { a.detail.join([ ]) }
    } else { a.detail }
    #a.links.map(((label, url)) => link(url, label)).join([, ]).
  ]
}
#if not short [
  #entry([2019], title: [*TechShift Summit (Fully Funded Participation).*])[
    Received full funding to attend the TechShift Summit in Chapel Hill, North Carolina, USA, including international travel and U.S. visa costs.
    As co-founder and coordinator, I represented efestus, a University of São Paulo student organisation addressing computing, data science, and technology ethics for social good.
  ]
]
#text(size: 8.5pt, fill: rgb("555555"))[
  #if short [
    The total uses fixed rates (#rates) and may differ from payments received.
  ] else [
    For comparison, amounts in BRL and USD are converted to EUR at fixed reporting rates (#rates).
    These rates may differ from current market rates. The total reflects the full value of each award and may differ from payments received to date.
  ]
  It excludes cash prizes, funding without a stated amount, and consortium budgets.
]
]


// ========================================================================
// Honours and awards
// ========================================================================

#let honors(short: false) = [
#let entry = entry.with(compact: short)
= Honours and Awards
#entry([2026], title: [*IRCAI Global Top 100, Outstanding (2025 edition).*])[
  Team recognition for BioAutoML from the International Research Centre on Artificial Intelligence (IRCAI), under the auspices of UNESCO.
  #if not short [Recognises accessible machine learning for life sciences supporting UN Sustainable Development Goals 3 (health) and 10 (reduced inequalities).]
  #if not short [Contributing developer of BioAutoML and current lead developer of BioAutoML-FAST.]
  #link("https://ircai.org/top100/entry/bioautoml-democratizing-machine-learning-in-life-sciences/")[Official recognition].
]
#entry([2024], title: [*J. F. Marar Artificial Intelligence Prize for Undergraduate Research* (#money("BRL", 10500)).])[
  Won the cash prize for _BioDeepFuse: Empowering Researchers in Life Sciences with Deep Learning_.
  #if not short [
    Inaugural award for ICMC-USP undergraduate AI research (2023 edition, presented in February 2024), selected unanimously by the committee on academic relevance, social relevance, alignment with the UN Sustainable Development Goals, and the student's academic performance.
    BioDeepFuse combines deep learning and handcrafted sequence features to make non-coding RNA classification more accessible to life-science researchers.
  ]
  #link("https://www.icmc.usp.br/noticias/6414-projeto-para-empoderar-pesquisadores-em-ciencias-da-vida-vence-premio-j-f-marar-de-inteligencia-artificial-para-a-graduacao")[USP award announcement].
]
#entry([2024], title: [*Prototypes for Humanity.*])[
  BioAutoML selected among *100 projects from nearly 3,000 submissions worldwide*.
  #if not short [
    Presented in Dubai in November 2024, showcasing automated machine learning that enables life-science researchers to analyse biological sequences with less programming expertise. Travel support is reported in Research Funding and Fellowships.
  ]
  #link("https://www.prototypesforhumanity.com/prototypes/bioautoml")[Selected project].
]
#if not short [
  #entry([2021], title: [*USP Diversity Award (Category Winner).*])[
    Co-presented LGBTecs, a University of São Paulo student initiative providing free introductory programming courses for transgender people.
    Our team won the LGBTQIAP+ Initiatives and Actions category of the 2nd USP Diversity Award, organised by Frente Poli Pride and Grêmio Politécnico at the University of São Paulo.
    #link("https://www.instagram.com/premiodiversidadeusp/p/CQzIXMpp8iz/?img_index=2")[Official recognition],
    #link("https://www.youtube.com/watch?v=YLHtUHfrEek&t=2410s")[Project presentation].
  ]
  #entry([2018], title: [*Latin American Robotics Competition (LARC), First Place, RoboCup Small Size League.*])[
    As a member of the Warthog Robotics software team at the University of São Paulo, I helped the team win first place in the RoboCup Small Size League at the 2018 Latin American Robotics Competition.
    I also competed in robotics events and taught Git and object-oriented programming to new members.
  ]
]
]


// ========================================================================
// Publications
// ========================================================================

// Shared bibliographic entries for both CVs. Preserve published author order.
#let papers = (
  fast: [#strong[de Almeida, B. L.], Bonidia, R. P., Bole, M., Avila-Santos, A. P., Stadler, P. F., Nunes da Rocha, U., & de Carvalho, A. C. P. L. F. (2026). BioAutoML-FAST: an automated machine-learning platform for reusable and benchmarked biological sequence models. #emph[bioRxiv]. #doi-link("https://doi.org/10.64898/2026.04.18.719383"). #strong[Under revision following peer review (major revision).]],
  mag2ena: [#strong[de Almeida, B. L. S.]#super[†], Avila-Santos, A. P.#super[†], Bole, M., Kamath, S., Bonidia, R. P., Stadler, P. F., de Carvalho, A. C. P. L. F., & Rocha, U. (2026). MAG2ENA: Streamlined Metadata Curation and Lifecycle Management for Metagenome-Assembled Genome Submission to ENA.],
  fair_microbiota: [Bole, M., Iyappan, A., Ernster, N. M., Barysch, S. V., Clavel, T., Kamath, S., #strong[de Almeida, B. L. S.], Magel, M., Magnúsdóttir, S., Pauvert, C., Reimer, L., Vandendorpe, J., Cassman, N. A., Kasmanas, J. C., Seidel, J., Soheili, M., McCue, L. A., de Carvalho, A. C. P. L. F., & Rocha, U. (2026). Enhancing FAIR Microbiota Research.],
  small_proteins: [Duan, Y., Santos-Júnior, C. D., Schmidt, T. S., Fullam, A., #strong[de Almeida, B. L.], Zhu, C., ... & Coelho, L. P. (2024). A catalog of small proteins from the global microbiome. Nature Communications, 15(1), 7563. #doi-link("https://doi.org/10.1038/s41467-024-51894-6").],
  deepfuse: [Avila Santos, A. P.#super[†], #strong[de Almeida, B. L.]#super[†], Bonidia, R. P., Stadler, P. F., Stefanic, P., Mandic-Mulec, I., ... & de Carvalho, A. C. (2024). BioDeepfuse: a hybrid deep learning approach with integrated feature extraction techniques for enhanced non-coding RNA classification. RNA Biology, 21(1), 410-421. #doi-link("https://doi.org/10.1080/15476286.2024.2329451").],
  entropy: [Bonidia, R. P., Avila Santos, A. P., #strong[de Almeida, B. L.], Stadler, P. F., Nunes da Rocha, U., Sanches, D. S., & De Carvalho, A. C. (2022). Information theory for biological sequence classification: A novel feature extraction technique based on Tsallis entropy. Entropy, 24(10), 1398. #doi-link("https://doi.org/10.3390/e24101398").],
  automl: [Bonidia, R. P., Santos, A. P. A., #strong[de Almeida, B. L.], Stadler, P. F., da Rocha, U. N., Sanches, D. S., & de Carvalho, A. C. (2022). BioAutoML: automated feature engineering and metalearning to predict noncoding RNAs in bacteria. Briefings in Bioinformatics, 23(4), bbac218. #doi-link("https://doi.org/10.1093/bib/bbac218").],
  hub: [Bonidia, R.#super[†], Florentino, B.#super[†], Barreto, M. C. A.#super[†], #strong[de Almeida, B. L. S.]#super[†], Constantino, J. L. R.#super[†], Tavares da Silva, D.#super[†], Zwicker, G. G., Rocha, U., Goedert, G., Struchiner, C., & de Carvalho, A. (2026). AutoAI Hub: From data to society, democratizing machine learning for everyone.],
  dominique: [Tavares, D., Barreto, M. C. A., #strong[de Almeida, B. L. S.], Florentino, B., Tetzner, F., Goedert, G., Struchiner, C., Bonidia, R., & de Carvalho, A. (2026). Dominique: An AI-Powered Fact-Checking Chatbot for Democratizing Access to Reliable Information. Oxford Open Digital Health, oqag045. #doi-link("https://doi.org/10.1093/oodh/oqag045").],
  bsb: [#strong[de Almeida, B. L. S.]#super[†], Queiroz, A. P.#super[†], Santos, A. P. A.#super[†], Bonidia, R. P., da Rocha, U. N., Sanches, D. S., & de Carvalho, A. C. P. D. L. F. (2021, November). Feature importance analysis of non-coding DNA/RNA sequences based on machine learning approaches. In Brazilian Symposium on Bioinformatics (pp. 81-92). Cham: Springer International Publishing. #doi-link("https://doi.org/10.1007/978-3-030-91814-9_8").],
)

#let publications(short: false) = [
#let cv-list = cv-list.with(dense: short, spacing: if short { 0.25em } else { 0.65em })
= Publications
#citation-metrics(json("../data/metrics.json"))
#text(size: 9pt)[#super[†] These authors contributed equally.]
#set text(size: 9.5pt) if short
#set par(leading: 0.36em) if short
== First- and Co-First-Author Publications
#cv-list(papers.deepfuse, papers.bsb)
== Contributing-Author Publications
#cv-list(papers.dominique, papers.small_proteins, papers.entropy, papers.automl)
== Manuscripts Under Review
#cv-list(papers.fast, papers.mag2ena, papers.fair_microbiota, papers.hub)
]


// ========================================================================
// Research software and resources
// ========================================================================

#let software(short: false) = [
#let entry = if short {
  (name, body) => block(above: 0.3em, below: 0.3em, breakable: false)[#strong(name). #body]
} else { entry }
= Research Software and Resources
#entry[BioAutoML-FAST][
  *Automated machine learning for DNA, RNA and protein sequences.* I lead the development of a web platform that trains and evaluates classification and regression models.
  #if not short [Researchers can reuse the repository's *64 trained models* or benchmark their own models against them.]
  #link("https://github.com/autoaihub/BioAutoML-FAST")[Code],
  #link("https://bioautoml.icmc.usp.br/")[Web application],
  #doi-link("https://doi.org/10.64898/2026.04.18.719383", label: [Preprint]).
]
#entry[BioAutoML][
  *Automated feature engineering and model selection.* Contributing developer.
  #if not short [Automates sequence-feature extraction and selection, algorithm recommendation, and hyperparameter tuning for biological sequence classification, including bacterial non-coding RNAs.]
  #link("https://github.com/Bonidia/BioAutoML")[Code],
  #doi-link("https://doi.org/10.1093/bib/bbac218", label: [Paper]).
]
#entry[BioDeepFuse][
  *Hybrid deep learning for non-coding RNA classification.* I am the lead developer of the software and co-first author of the methods paper.
  BioDeepFuse combines convolutional or bidirectional LSTM networks with handcrafted sequence features to capture complementary sequence patterns.
  #if not short [Includes training and evaluation scripts, datasets, and experimental results for bacterial RNA classification.]
  #link("https://github.com/brenoslivio/BioDeepFuse")[Code],
  #doi-link("https://doi.org/10.1080/15476286.2024.2329451", label: [Paper]).
]
#entry[MAG2ENA][
  *Metagenome-assembled genome submission to the European Nucleotide Archive (ENA).* I led development of MAG2ENA within NFDI4Microbiota.
  #if not short [Researchers have submitted *608,796 MAGs* to ENA through MAG2ENA. Its web and command-line tools support metadata curation, validation against the MIMAG checklist, genome submission and updates to existing ENA records.]
  #link("https://github.com/NFDI4Microbiota/MAG2ENA")[Code],
  #link("https://web.app.ufz.de/mag2ena/")[Web application].
]
]


// ========================================================================
// Invited talks and conference presentations
// ========================================================================

#let isme_program_url = "https://isme-microbes.org/media/documents/isme20-full-programme-overview3.pdf#page=29"
#let invited = [#strong[de Almeida, B. L.] Da bancada ao teclado: ferramentas gratuitas para a pesquisa científica \[From bench to keyboard: free tools for scientific research\]. #strong[Invited talk], 36th Summer Course in Physiology and Pharmacology, Federal University of Minas Gerais (UFMG), Brazil. January 2027. #emph[Scheduled.]]
#let isme_oral_event = [#strong[Oral presentation], 20th International Symposium on Microbial Ecology (ISME20), Auckland, New Zealand, 18 August 2026 (MS13, Computational Approaches in Microbial Ecology). #link(isme_program_url)[Conference programme].]
#let isme_oral = [#strong[de Almeida, B. L.], Kamath, S., Santos, A. P. A., Bonidia, R. P., Espíndola-Hernández, P., Stadler, P. F., Wierckx, N., Borchert, E., Rother, D., Oliveira, A., de Carvalho, A. C. P. L. F., & Rocha, U. N. Combining protein language models with different architectures expands protein family annotation 14.2-fold across 16 million open reading frames from 3,802 environmental metagenomes. #isme_oral_event]
// Titles and author order follow the supplied CV/website; source links verify the event records.
// Numerical results are retained as presentation titles, not independent achievement claims.
// Verified 2026-10-18: VAAM abstract SL-CM-01; BAGECO flash-talk abstract FT043.
// Helmholtz AI title/authors and 5 June 2025 presentation date come from the
// personal research and events pages; the official 2025 archive's programme link is unavailable.
#let vaam_oral_event = [#strong[Oral presentation], VAAM Annual Conference, Berlin, Germany, 22–25 March 2026 (SL-CM-01, Computational Microbiology). #link("https://vaam-kongress.de/fileadmin/vaam/2026/docs/2026/VAAM2026_Abstract_booklet.pdf")[Abstract book].]
#let vaam_oral = [#strong[de Almeida, B. L. S.], Kamath, S., Santos, A. P. A., Bonidia, R. P., Espíndola-Hernández, P., Stadler, P. F., Wierckx, N., Borchert, E., Rother, D., Oliveira, A., de Carvalho, A. C. P. L. F., & Rocha, U. N. Different protein language models uncover 23.21% of the functional dark matter across 16 million open reading frames recovered from thousands of environmental metagenomes. #vaam_oral_event]
#let helmholtz_oral_event = [#strong[Oral presentation], Helmholtz AI Conference 2025, Messe Karlsruhe, Rheinstetten, Germany, 5 June 2025. #link("https://www.helmholtz.de/assets/ai/Conference_programme_HAICON25.pdf#page=12")[Conference programme]]
#let helmholtz_oral = [#strong[de Almeida, B. L. S.], Kamath, S., Santos, A. P. A., Bonidia, R. P., Espíndola-Hernández, P., Stadler, P. F., Oliveira, A., de Carvalho, A. C. P. L. F., & Rocha, U. N. Unveiling protein domains and families in 183,044 novel orthologs exploring multiple protein language models and over 16 million open reading frames recovered from thousands of terrestrial metagenomes. #helmholtz_oral_event]
#let bageco_flash_event = [17th Symposium on Genetics and Bacterial Ecology (BAGECO 2025), 2025, Graz, Austria. #strong[Flash talk], 4 July 2025 (FT043). #link("https://bageco.org/fileadmin/bageco/2025/BAGECO2025_Abstractbooklet.pdf#page=257")[Abstract].]
#let bageco_flash = [#strong[de Almeida, B. L.], Kamath, S., Santos, A. P. A., Bonidia, R. P., Espíndola-Hernández, P., Stadler, P. F., Oliveira, A., de Carvalho, A. C. P. L. F., & Rocha, U. N. Exploration of multiple protein language models and over 16 million open reading frames recovered from thousands of terrestrial metagenomes uncover protein domains and families in 13,486 previously unknown orthologs. In: #bageco_flash_event]
#let oral_presentations = (isme_oral, vaam_oral, bageco_flash, helmholtz_oral)

#let abstracts = (
  [#strong[de Almeida, B. L.], Bonidia, R. P., Bole, M., Santos, A. P. A., Stadler, P. F., Rocha, U. N., & de Carvalho, A. C. P. L. F. From sequences to traits: An AI-driven AutoML framework for genome-resolved microbial ecology. In: 20th International Symposium on Microbial Ecology (ISME20), 2026, Auckland, New Zealand.],
  [Bonidia, R. P., Florentino, B. R., Barreto, M. C. A., #strong[de Almeida, B. L.], Constantino, J. L. R., Silva, D. T., Rocha, U. N., Goedert, G. T., Struchiner, C. J., & de Carvalho, A. C. P. L. F. AutoAI Hub: From Data to Society, Democratizing Machine Learning for Everyone. In: Human Genome Meeting 2026, 2026, Athens, Greece.],
  [Santos, A. P. A., #strong[de Almeida, B. L.], Bole, M., Kamath, S., & Rocha, U. N. A FAIR-by-Design and Standard-Compliant System for Automated Submission of Microbial Genomes to the European Nucleotide Archive. In: VAAM Annual Conference, 2026, Berlin, Germany.],
  [Bonidia, R. P., Santos, A. P. A., #strong[de Almeida, B. L.], Stadler, P. F., Rocha, U. N., Sanches, D. S., & de Carvalho, A. C. P. L. F. BioAutoML: End-to-End Machine Learning Package for Life Sciences. In: 10th FEMS Congress of European Microbiologists, 2023, Hamburg, Germany.],
)

#let presentations(short: false) = [
#if not short [
  = Invited Talks and Conference Presentations
  == Invited Talks
  #cv-list(invited)
]
#heading(level: if short { 1 } else { 2 })[
  #if short [Selected Presentations] else [Oral Presentations and Flash Talks]
]
// Full citations preserve the reported titles. Short summaries describe the presented work.
// VAAM SL-CM-01, abstract book p. 62 (PDF p. 64), reports 453,261 additional
// annotated orthogroups across 93 bacterial and 10 archaeal phyla. Evolutionary
// diversity describes this taxonomic breadth, not a separate phylogenetic analysis.
#if short {
  for talk in (
    (year: [2026], event: [ISME20, Auckland], subject: [Protein language models for protein-family annotation in environmental metagenomes.], url: isme_program_url),
    (year: [2026], event: [VAAM, Berlin], subject: [Protein language models annotating 453,261 additional orthogroups across microbial evolutionary diversity: 93 bacterial and 10 archaeal phyla.], url: "https://vaam-kongress.de/fileadmin/vaam/2026/docs/2026/VAAM2026_Abstract_booklet.pdf#page=64"),
    (year: [2025], event: [Helmholtz AI, Messe Karlsruhe], subject: [Protein language models for domain and family annotation of 183,044 novel orthogroups.], url: "https://www.helmholtz.de/assets/ai/Conference_programme_HAICON25.pdf#page=12"),
  ) {
    entry(talk.year, compact: true)[#strong(link(talk.url, talk.event)), oral presentation. #talk.subject]
  }
} else { cv-list(..oral_presentations) }
#if not short [
  == Conference Abstracts and Posters
  #cv-list(..abstracts)
  #link("https://breno.science/works/")[Additional conference contributions and abstracts].
]
]


// ========================================================================
// Professional development and community leadership
// ========================================================================

#let development() = [
== Selected Professional Development
#entry[2026][*#link("https://drive.proton.me/urls/5YXJS8X5KR#etMhT9fJz5KU")[ELIXIR-GOBLET Train-the-Trainer].* Attended online, 23–26 November 2026.]
#entry[2025][*#link("https://drive.proton.me/urls/2DR0TW13D0#i0pmO2VAL82l")[Summer School in Trends in Multi-omics Data Analysis for Microbial Ecology and Biotechnology]*, UFZ, Leipzig.]
#entry[2024][*#link("https://drive.proton.me/urls/3Q8P53S39C#gKAaMUKZOLDK")[15th Summer Course in Bioinformatics]*, FMUSP, São Paulo.]
#entry[2022][#link("https://www.coursera.org/account/accomplishments/specialization/certificate/BYCX99DXABCJ")[_Data Science_] specialisation, Johns Hopkins University, Coursera.]
#entry[2021][#link("https://www.coursera.org/account/accomplishments/specialization/certificate/59AUTJCREFWL")[_Applied Data Science with Python_] specialisation, University of Michigan, Coursera.]
#entry[2020][#link("https://courses.edx.org/certificates/680f0dae6e0c40788d2a7ebadf3a557c")[_Nutrition and Health: Human Microbiome_], Wageningen University, edX.]
]

#let community(short: false) = [
#let entry = entry.with(compact: short)
#if not short [== Community and Student Leadership]
#entry([2025 – Present], title: [*Community Administrator, ICMC-USP Student Community.*])[
  Manage an independent online academic community of approximately 2,000 members#if not short [, helping students share information and support one another].
]
#entry([2018 – 2021], title: [*Co-founder and coordinator, efestus*, University of São Paulo.])[
  I received full funding to represent our computing outreach group at the 2019 TechShift Summit in Chapel Hill and collaborated with Tecs on LGBTecs, which won a 2021 USP Diversity Award.
]
#if not short [
  #entry[2017 – 2019][*Software division member, Warthog Robotics*, University of São Paulo.
    I helped develop software for our soccer robots, taught classes in Git and object-oriented programming to new members, and competed on the team that won the RoboCup Small Size League at the 2018 Latin American Robotics Competition (LARC).]
]
]


// ========================================================================
// Teaching and mentoring
// ========================================================================

#let teaching(short: false) = [
#let entry = entry.with(compact: short)
= Teaching and Mentoring
#entry([2026 – Present], title: [*Certified Carpentries Instructor.*])[
  I will deliver hands-on data science workshops for the Helmholtz Information & Data Science Academy (HIDA) and at my home institute.
]
#entry([2025 – 2026], title: [*Instructor, UFZ Summer School on Trends in Multi-Omics Data Analysis for Microbial Ecology and Biotechnology*, Leipzig.])[
  #if not short { parbreak() }
  Taught Unix/Bash/Git, machine learning, and sequence annotation to approximately 30 participants across two editions, delivering approximately 20 hours of instruction.
  #link("https://github.com/brenoslivio/UFZ_SummerSchool")[Teaching materials (GitHub)].
]
#entry([09.2025], title: [*Instructor, NFDI4Microbiota workshop, 13th International Symposium on Anaerobic Microbiology (ISAM)*, Leipzig.])[
  Taught submission of research data and metadata to public repositories to approximately 20 students.
]
#entry([06.2025], title: [*Co-organiser and instructor, Metagenomics workshop, 17th Symposium on Bacterial Genetics and Ecology (BAGECO)*, Graz.])[
  #if not short { parbreak() }
  Taught experimental design, computer experiments, and end-to-end sequence analysis with BioAutoML to approximately 20 students.
  #link("https://bageco.org/fileadmin/bageco/2025/docs/Metagenomics_WS.pdf")[Workshop programme].
  // Source: https://bageco.org/fileadmin/bageco/2025/docs/Metagenomics_WS.pdf lists Breno among the organisers.
]
#entry([05.2021 – 11.2022], title: [*Teaching Assistant, University of São Paulo.*])[
  #if not short { parbreak() }
  Eight hours/week across Object-Oriented Analysis and Design, Statistics, Fundamentals of Data Science, and Computational Visualization, serving approximately 150 students in total.
  #if not short [Graded assignments, prepared exams, and delivered practical lectures.]
]
#if not short { block(breakable: false, development()) }
]


// ========================================================================
// Academic service
// ========================================================================

#let reviewing = (
  (date: [2026 – Present], journal: [Computational and Structural Biotechnology Journal.], detail: [One review (1 manuscript).]),
  (date: [2026 – Present], journal: [Journal of Thermal Biology.], detail: [Three reviews (1 manuscript).]),
  (date: [2025 – Present], journal: [Briefings in Bioinformatics.], detail: [Two reviews (1 manuscript).]),
)

#let service(short: false) = [
= Academic Service
#if short [
  *Journal Peer Review.* #reviewing.map(r => emph(r.journal)).join([ ])
] else [
  == Journal Peer Review
  #for r in reviewing { entry(r.date)[#strong(r.journal) #r.detail] }
  == Research Symposium Evaluation
]
#entry(if short { [] } else { [2026] }, compact: short)[
  #if short [*Research Symposium Evaluation.* ]
  *Evaluator at the 34th SIICUSP*, University of São Paulo#if short [ (2026)].
  #if not short [Simpósio Internacional de Iniciação Científica e Tecnológica da Universidade de São Paulo.]
]
#if not short [
  == Thesis Examination Committees
]
#entry(compact: short)[][
  #if short [*Thesis Examination Committees.* ]Member of eight undergraduate thesis examination committees.
]
#community(short: short)
]


// ========================================================================
// Technical skills
// ========================================================================

#let sequence-tools = [Biopython, BLAST, Prodigal, OrthoFinder, Anvi'o, HMMER, Infernal, DIAMOND, MMSeqs2.]

#let skills(short: false) = [
#let entry = entry.with(compact: short, label-width: 28mm, compact-gap: 0.3em)
= Technical Skills
#entry[Programming][Python, R, Bash, Nix, SQL, Java, C, C++.]
#entry[Modelling and data][Scikit-learn, TensorFlow, Pandas, Polars, NumPy, SciPy, NetworkX.]
#entry[Sequence analysis][#sequence-tools]
#entry[Research tools][Git, Linux, Jupyter, R Markdown, #LaTeX, Typst, Matplotlib, Plotly, Streamlit.]
#entry[Languages][Portuguese (native), English (C1), German (A1.2).]
]


// ========================================================================
// Professional memberships
// ========================================================================

#let memberships(short: false) = [
#if not short [
  = Professional Memberships
  International Society for Microbial Ecology (ISME), since October 2025.
  #linebreak()
  Federation of European Microbiological Societies (FEMS), since November 2025.
  #linebreak()
  Society for Molecular Biology and Evolution (SMBE), since December 2026.
]
]


// ========================================================================
// Document assembly: section order and page breaks
// ========================================================================

#let document(short: false) = {
  show: cv.with(short: short)
  header(short: short)
  education(short: short)
  experience(short: short)
  {
    if not short {
      set text(size: 10pt)
      set par(leading: 0.45em)
      funding(short: short)
      honors(short: short)
    } else {
      funding(short: short)
      honors(short: short)
    }
  }
  publications(short: short)
  if not short { collaborations() }
  if not short { software() }
  presentations(short: short)
  teaching(short: short)
  // Keep these compact sections intact when a page is nearly full.
  block(above: if short { 0.8em } else { 0.9em }, breakable: false, service(short: short))
  block(breakable: false, skills(short: short))
  memberships(short: short)
}
