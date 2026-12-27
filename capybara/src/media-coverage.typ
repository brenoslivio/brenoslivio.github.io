// Media coverage, Breno Livio Silva de Almeida
// Self-contained. Compile with Typst 0.15 or newer. No packages or local assets.
// Data rows are (outlet, original headline, publication date, link).
// The 98 entries retain the order and URLs of the 14 December 2026 press archive.
// No day was inferred from the relative ages on two Jornal Primeira Página items.
// Revista IBEF Rio identifies issue 120 by year. Patrícia Finotti gives no date.

#let items = (
  ("A Gazeta de Rondônia Digital", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659355"),
  ("A Página Regional", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659350"),
  ("ACidade ON", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "15 Nov 2025", "https://www.acidadeon.com/cotidiano/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa/"),
  ("Agência FAPESP", "Projeto financiado pela FAPESP com foco em IA e ensino de matemática é premiado pelo Google", "16 Dec 2025", "https://agencia.fapesp.br/index.php/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/56816"),
  ("Agência FAPESP", "Projeto visa democratizar uso de aprendizado de máquina nas ciências biológicas", "28 Feb 2024", "https://agencia.fapesp.br/projeto-visa-democratizar-uso-de-aprendizado-de-maquina-nas-ciencias-biologicas/50952"),
  ("Agência SP", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659337"),
  ("Agora Diário", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659340"),
  ("Alto Tietê News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659346"),
  ("Arena de Notícias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659357"),
  ("AW TV News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659365"),
  ("Bom Dia Baixada", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659426"),
  ("Bom Dia Barretos", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659427"),
  ("Bom dia Sorocaba", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659362"),
  ("Candeias Mix", "Premiação do Google Reconhece Projeto da FAPESP em IA e Ensino de Matemática", "16 Dec 2025", "https://namidia.fapesp.br/premiacao-do-google-reconhece-projeto-da-fapesp-em-ia-e-ensino-de-matematica/659173"),
  ("Capital Política", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659367"),
  ("Carioca de Suzano Notícias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://cariocadesuzano.com.br/2025/12/18/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/"),
  ("Ceará em Pauta", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659431"),
  ("CNN Brasil", "Projeto brasileiro com foco em IA e matemática é premiado pelo Google", "17 Dec 2025", "https://namidia.fapesp.br/projeto-brasileiro-com-foco-em-ia-e-matematica-e-premiado-pelo-google/659224"),
  ("Conect Show Noticias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659372"),
  ("Correio da Manhã", "Projeto da USP é único brasileiro premiado pelo Google", "18 Dec 2025", "https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2025/12/242678-projeto-da-usp-e-unico-brasileiro-premiado-pelo-google.html"),
  ("Da Hora Bataguassu", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659335"),
  ("Diga Notícias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659342"),
  ("É Destaque Brasília", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659347"),
  ("FocoNews", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659352"),
  ("Gazeta Bahia", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659356"),
  ("Gazeta dos Municipios online", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659361"),
  ("Giro 1 online", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659366"),
  ("Grupo Bom dia", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659451"),
  ("Guia Limeira", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659433"),
  ("ICMC-USP Notícias", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "12 Nov 2025", "https://icmc.usp.br/noticias/7263-google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa"),
  ("ICMC-USP Notícias", "Projeto para empoderar pesquisadores em ciências da vida vence Prêmio J.F. Marar de Inteligência Artificial para a Graduação", "16 Feb 2024", "https://icmc.usp.br/noticias/6414-projeto-para-empoderar-pesquisadores-em-ciencias-da-vida-vence-premio-j-f-marar-de-inteligencia-artificial-para-a-graduacao"),
  ("ICMC-USP Notícias", "Prêmio de inteligência artificial recebe inscrições de estudantes de graduação do ICMC e oferece R$ 10,5 mil ao vencedor", "24 Jun 2026", "https://www.icmc.usp.br/noticias/7582-premio-de-inteligencia-artificial-recebe-inscricoes-de-estudantes-de-graduacao-do-icmc-e-oferece-r-10-5-mil-ao-vencedor"),
  ("ICMC-USP Notícias", "Projeto da USP para previsão e controle de pandemias é a única do país entre as 21 melhores ideias contempladas em chamada global", "25 Feb 2025", "https://icmc.usp.br/noticias/6891-projeto-da-usp-para-previsao-e-controle-de-pandemias-e-a-unica-do-pais-entre-as-21-melhores-ideias-contempladas-em-chamada-globa"),
  ("ICMC-USP Notícias", "Unesco reconhece projetos da USP São Carlos entre as principais soluções de inteligência artificial para desafios globais", "12 Mar 2026", "https://icmc.usp.br/noticias/7411-unesco-reconhece-projetos-da-usp-sao-carlos-entre-as-principais-solucoes-de-inteligencia-artificial-para-desafios-globais"),
  ("ICMC-USP Notícias", "Projeto premiado do ICMC avança e amplia uso de inteligência artificial em estudos de DNA, RNA e proteínas", "11 Sep 2026", "https://www.icmc.usp.br/noticias/7687-projeto-premiado-do-icmc-avanca-e-amplia-uso-de-inteligencia-artificial-em-estudos-de-dna-rna-e-proteinas"),
  ("InvestSP", "Unesco reconhece projetos da USP São Carlos entre as principais soluções de inteligência artificial para desafios globais", "19 Mar 2026", "https://investsp.org.br/noticias/unesco-reconhece-projetos-da-usp-sao-carlos-entre-as-principais-solucoes-de-inteligencia-artificial-para-desafios-globais/"),
  ("J1 Notícias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659369"),
  ("Jero Aqui", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659336"),
  ("Jornal da Raposo", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659343"),
  ("Jornal da USP", "Projetos da USP estão entre os 100 melhores do mundo em IA para o desenvolvimento sustentável", "18 Mar 2026", "https://jornal.usp.br/universidade/projetos-da-usp-estao-entre-os-100-melhores-do-mundo-em-ia-para-o-desenvolvimento-sustentavel/"),
  ("Jornal de Uberaba online", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659348"),
  ("Jornal Desperta Cidade", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "19 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659434"),
  ("Jornal Online Alagoas", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659353"),
  ("Jornal Primeira Página", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "13 Nov 2025", "https://jornalpp.com.br/noticias/cidades/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa/"),
  ("Jornal Primeira Página", "Projeto da USP para previsão e controle de pandemias é a única do país entre as 21 melhores ideias contempladas em chamada global", "Jul 2025", "https://jornalpp.com.br/noticias/cidades/projeto-da-usp-para-previsao-e-controle-de-pandemias-e-a-unica-do-pais-entre-as-21-melhores-ideias-contempladas-em-chamada-global/"),
  ("Jornal Primeira Página", "Unesco reconhece projetos da USP São Carlos entre as principais soluções de inteligência artificial para desafios globais", "Mar 2026", "https://jornalpp.com.br/noticias/cidades/unesco-reconhece-projetos-da-usp-sao-carlos-entre-as-principais-solucoes-de-inteligencia-artificial-para-desafios-globais/"),
  ("Jornal Primeira Página", "Projeto de São Carlos é premiado por uso de IA em estudos genéticos", "12 Sep 2026", "https://jornalpp.com.br/noticias/cidades/projeto-de-sao-carlos-e-premiado-por-uso-de-ia-em-estudos-geneticos/"),
  ("Jornal Tabloide online (Cotia, SP)", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659358"),
  ("Juristec", "Projeto brasileiro com foco em IA e matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-brasileiro-com-foco-em-ia-e-matematica-e-premiado-pelo-google/659275"),
  ("Manchete Nacional", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "19 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659507"),
  ("Manchete Política", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659364"),
  ("MS em Foco", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659438"),
  ("Narciso News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659370"),
  ("O Correspondente", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659359"),
  ("O Repórter Regional online", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659446"),
  ("Oeste 360", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659334"),
  ("Olhar Dinâmico (SP)", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659339"),
  ("Panorâmica News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659344"),
  ("Patrícia Finotti", "Projeto para empoderar pesquisadores em ciências da vida vence Prêmio J.F. Marar de Inteligência Artificial para a Graduação", "n.d.", "https://www.patriciafinotti.com.br/projeto-para-empoderar-pesquisadores-em-ciencias-da-vida-vence-premio-j-f-marar-de-inteligencia-artificial-para-a-graduacao/"),
  ("Penha News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659349"),
  ("Planeta Osasco", "Pesquisas brasileiras recebem Google PhD Fellowship 2025 em IA", "20 Dec 2025", "https://namidia.fapesp.br/pesquisas-brasileiras-recebem-google-phd-fellowship-2025-em-ia/660126"),
  ("Portal ABC News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "19 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659450"),
  ("Portal Brasil News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659354"),
  ("Portal de Notícias Estado Maior", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659432"),
  ("Portal do Viola News", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659363"),
  ("Portal Globo Cidade", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659368"),
  ("Portal NA - Nécessaire Affaires", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659374"),
  ("Portal Naval", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "14 Nov 2025", "https://portalnaval.com.br/academy/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa/"),
  ("Portal Naval", "Projeto para empoderar pesquisadores em ciências da vida vence Prêmio J.F. Marar de Inteligência Artificial para a Graduação", "16 Feb 2024", "https://portalnaval.com.br/academy/projeto-para-empoderar-pesquisadores-em-ciencias-da-vida-vence-premio-jf-marar-de-inteligencia-artificial-para-a-graduacao/"),
  ("Portal Super People", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659371"),
  ("Portal USP São Carlos", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "13 Nov 2025", "https://saocarlos.usp.br/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa/"),
  ("Portal USP São Carlos", "Projeto para empoderar pesquisadores em ciências da vida vence Prêmio J.F. Marar de Inteligência Artificial para a Graduação", "16 Feb 2024", "https://saocarlos.usp.br/projeto-para-empoderar-pesquisadores-em-ciencias-da-vida-vence-premio-j-f-marar-de-inteligencia-artificial-para-a-graduacao/"),
  ("Portal USP São Carlos", "Prêmio de inteligência artificial recebe inscrições de estudantes de graduação do ICMC e oferece R$ 10,5 mil ao vencedor", "24 Jun 2026", "https://saocarlos.usp.br/premio-de-inteligencia-artificial-recebe-inscricoes-de-estudantes-de-graduacao-do-icmc-e-oferece-r-105-mil-ao-vencedor/"),
  ("Portal USP São Carlos", "Projeto da USP para previsão e controle de pandemias é a única do país entre as 21 melhores ideias contempladas em chamada global", "26 Feb 2025", "https://saocarlos.usp.br/projeto-da-usp-para-previsao-e-controle-de-pandemias-e-a-unica-do-pais-entre-as-21-melhores-ideias-contempladas-em-chamada-globa/"),
  ("Portal USP São Carlos", "Unesco reconhece projetos da USP São Carlos entre as principais soluções de inteligência artificial para desafios globais", "12 Mar 2026", "https://saocarlos.usp.br/unesco-reconhece-projetos-da-usp-sao-carlos-entre-as-principais-solucoes-de-inteligencia-artificial-para-desafios-globais/"),
  ("Portal USP São Carlos", "Projeto premiado do ICMC avança e amplia uso de inteligência artificial em estudos de DNA, RNA e proteínas", "11 Sep 2026", "https://saocarlos.usp.br/projeto-premiado-do-icmc-avanca-e-amplia-uso-de-inteligencia-artificial-em-estudos-de-dna-rna-e-proteinas/"),
  ("Portal VV8", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659341"),
  ("Rádio Verona - 87,9 FM", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659338"),
  ("Rede Bom Dia São Paulo (São Paulo)", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659345"),
  ("Revista DATAVENIA online", "Projeto brasileiro com foco em IA e matemática é premiado pelo Google", "17 Dec 2025", "https://namidia.fapesp.br/projeto-brasileiro-com-foco-em-ia-e-matematica-e-premiado-pelo-google/659226"),
  ("Revista IBEF Rio", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "2026", "https://ibefrio.org.br/revistas/Revista_IBEF_n_120_compressed.pdf#page=31"),
  ("RM7 Portal de notícias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659351"),
  ("São Carlos Agora", "Google seleciona aluno da USP São Carlos para programa internacional", "13 Nov 2025", "https://www.saocarlosagora.com.br/cidade/2025/11/13/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional.html"),
  ("São Carlos Dia e Noite", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "13 Nov 2025", "https://namidia.fapesp.br/index.php/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa/651136"),
  ("São Gonçalo Agora", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659360"),
  ("Secretaria da Educação de SP", "Projeto financiado pela FAPESP com foco em IA e ensino de matemática é premiado pelo Google", "17 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659260"),
  ("Suzano TV", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "19 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659425"),
  ("Tá no site", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659373"),
  ("THAP Notícias", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659375"),
  ("TN Petróleo", "Google seleciona aluno da USP São Carlos para programa internacional de bolsas de pesquisa", "14 Nov 2025", "https://tnpetroleo.com.br/academy/google-seleciona-aluno-da-usp-sao-carlos-para-programa-internacional-de-bolsas-de-pesquisa/"),
  ("TN Petróleo", "Projeto para empoderar pesquisadores em ciências da vida vence Prêmio J.F. Marar de Inteligência Artificial para a Graduação", "16 Feb 2024", "https://tnpetroleo.com.br/academy/projeto-para-empoderar-pesquisadores-em-ciencias-da-vida-vence-premio-jf-marar-de-inteligencia-artificial-para-a-graduacao/"),
  ("TV Caparaó", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659378"),
  ("TV Interbam", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659380"),
  ("UTFPR Notícias", "Projeto que simplifica diagnósticos de doenças com IA é finalista do Prêmio Santander", "10 Sep 2024", "https://www.utfpr.edu.br/noticias/geral/projeto-que-simplifica-diagnosticos-de-doencas-com-ia-e-finalista-do-premio-santander"),
  ("Vamos adiante", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659382"),
  ("Viva Pariquera", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659385"),
  ("VNS - Vi no Site", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659384"),
  ("VotuMais (SP)", "Projeto financiado pela Fapesp com foco em IA e ensino de matemática é premiado pelo Google", "18 Dec 2025", "https://namidia.fapesp.br/projeto-financiado-pela-fapesp-com-foco-em-ia-e-ensino-de-matematica-e-premiado-pelo-google/659387"),
)

// Keep entries from each outlet together.
#let groups = items.fold((), (acc, row) => {
  if acc.len() == 0 or acc.last().first().first() != row.first() {
    acc.push((row,))
  } else {
    acc.last().push(row)
  }
  acc
})

#let author = "Breno Livio Silva de Almeida"
#let purple = rgb("630d91")
#let muted = rgb("555555")
#let rule = rgb("dedbe4")
#set document(date: none, title: author + ", Media coverage", author: author)
#set text(font: "Libertinus Serif", size: 10.5pt, lang: "en", region: "GB")
#set par(leading: 0.45em, spacing: 0pt)
#set page(
  paper: "a4",
  margin: (x: 18mm, top: 32mm, bottom: 19mm),
  header-ascent: 5mm,
  header: [
    #text(size: 19pt, weight: "bold")[Media coverage] #h(1fr) #text(size: 12pt, author)
    #v(6pt)
    #text(fill: muted)[#items.len() publications across #groups.len() outlets and institutional channels]
    #h(1fr) #text(fill: muted)[Archive dated 14 December 2026]
  ],
  footer-descent: 5mm,
  footer: context [
    #set text(size: 9pt, fill: muted)
    Includes syndicated coverage and institutional news. Dates are shown as reported. “n.d.” indicates no date.
    #h(1fr) #counter(page).display("1 / 1", both: true)
  ],
)

#table(
  columns: (42mm, 1fr, 24mm),
  align: (left, left, right),
  stroke: none,
  inset: (x: 0pt, y: 4pt),
  table.header(
    table.hline(stroke: 0.6pt + rgb("bc5fed").lighten(35%)),
    [*Outlet*], [*Headline* #text(size: 9pt, fill: muted)[(select to open source)]], [*Published*],
    table.hline(stroke: 0.5pt + rule),
  ),
  ..groups.map(group => (
    table.cell(rowspan: group.len(), breakable: false, inset: (right: 9pt),
      text(weight: "bold", group.first().first())),
    ..group.map(((_, headline, date, url)) => (
      link(url, text(lang: "pt", region: "BR", fill: purple, headline)),
      text(size: 9.5pt, fill: muted, date),
      table.hline(stroke: 0.35pt + rule),
    )).flatten(),
  )).flatten(),
)
