export const CURRICULUM_BLOCKS = [
  {
    id: 'block-01',
    code: 'BLOCK_01',
    title: 'Entorno de trabajo y Python para Datos',
    subtitle: 'Verano',
    accent: 'cyan',
    modules: [
      {
        id: 'mod-1.1',
        code: 'MOD_1.1',
        title: 'Terminal (CLI)',
        techs: [{ slug: 'gnubash', label: 'GNU Bash' }],
        items: [
          { id: 'm1.1-1', text: 'Navegación: `pwd`, `ls`/`dir`, `cd`' },
          { id: 'm1.1-2', text: 'Gestión de archivos: `mkdir`, `cp`, `mv`, `rm`' },
          { id: 'm1.1-3', text: 'Rutas relativas vs. absolutas y autocompletado con `Tab`' },
        ],
        boss: {
          id: 'm1.1-boss',
          text: 'Crear carpetas, mover archivos y ejecutar un script de Python desde consola sin usar el mouse.',
        },
        resources: [
          {
            id: 'res-1.1-1',
            title: 'The Missing Semester of Your CS Education (MIT) - Shell',
            url: 'https://missing.csail.mit.edu/2020/course-shell/',
            type: 'course',
            lang: 'EN',
          },
          {
            id: 'res-1.1-2',
            title: 'Microsoft Learn: Introducción a Bash / CLI',
            url: 'https://learn.microsoft.com/es-es/training/modules/bash-introduction/',
            type: 'interactive',
            lang: 'ES',
          },
          {
            id: 'res-1.1-3',
            title: 'MDN: Curso intensivo de línea de comandos',
            url: 'https://developer.mozilla.org/es/docs/Learn/Tools_and_testing/Understanding_client-side_tools/Command_line',
            type: 'docs',
            lang: 'ES',
          },
        ],
      },
      {
        id: 'mod-1.2',
        code: 'MOD_1.2',
        title: 'Git y GitHub',
        techs: [
          { slug: 'git', label: 'Git' },
          { slug: 'github', label: 'GitHub' },
        ],
        items: [
          { id: 'm1.2-1', text: 'Flujo local: `git init`, `status`, `add`, `commit`, `log`' },
          { id: 'm1.2-2', text: 'Trabajo remoto: `remote`, `push`, `pull`, `clone`' },
          { id: 'm1.2-3', text: 'Ramas (Branching): `git switch -c` y `git merge`' },
          { id: 'm1.2-4', text: 'Higiene: archivo `.gitignore` y resolver un conflicto simple de merge' },
        ],
        boss: {
          id: 'm1.2-boss',
          text: 'Repositorio público en GitHub con 5+ commits descriptivos, una rama mergeada a `main` y un `README.md`.',
        },
        resources: [
          {
            id: 'res-1.2-1',
            title: 'GitHub Skills (Cursos interactivos oficiales)',
            url: 'https://skills.github.com/',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-1.2-2',
            title: 'Learn Git Branching (Práctica visual interactiva)',
            url: 'https://learngitbranching.js.org/?locale=es_AR',
            type: 'interactive',
            lang: 'ES',
          },
          {
            id: 'res-1.2-3',
            title: 'Microsoft Learn: Introducción a Git',
            url: 'https://learn.microsoft.com/es-es/training/modules/intro-to-git/',
            type: 'course',
            lang: 'ES',
          },
          {
            id: 'res-1.2-4',
            title: 'Pro Git Book (Libro oficial gratuito)',
            url: 'https://git-scm.com/book/es/v2',
            type: 'docs',
            lang: 'ES',
          },
        ],
      },
      {
        id: 'mod-1.3',
        code: 'MOD_1.3',
        title: 'Python Core (Fundamentos)',
        techs: [{ slug: 'python', label: 'Python' }],
        items: [
          {
            id: 'm1.3-1',
            text: 'Sintaxis básica: variables, tipos de datos (`int`, `float`, `str`, `bool`) y operadores',
          },
          {
            id: 'm1.3-2',
            text: 'Control de flujo: `if/elif/else`, bucles `for` y `while`',
          },
          {
            id: 'm1.3-3',
            text: 'Estructuras de datos: listas, tuplas, diccionarios, sets y *list comprehensions*',
          },
          {
            id: 'm1.3-4',
            text: 'Modularización: funciones (`def`, parámetros, `return`) e importación de librerías',
          },
          {
            id: 'm1.3-5',
            text: 'Entorno profesional: entornos virtuales (`venv`), `pip` y `requirements.txt`',
          },
          {
            id: 'm1.3-6',
            text: 'Archivos y errores: lectura/escritura de `.txt`/`.csv` y `try/except`',
          },
        ],
        boss: {
          id: 'm1.3-boss',
          text: 'Escribir un script de 50-100 líneas que lea datos desordenados, los limpie con funciones propias y guarde un archivo nuevo.',
        },
        resources: [
          {
            id: 'res-1.3-1',
            title: 'Python.org: Tutorial oficial en español',
            url: 'https://docs.python.org/es/3/tutorial/',
            type: 'docs',
            lang: 'ES',
          },
          {
            id: 'res-1.3-2',
            title: 'Kaggle Learn: Python',
            url: 'https://www.kaggle.com/learn/python',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-1.3-3',
            title: "CS50's Introduction to Programming with Python (Harvard)",
            url: 'https://cs50.harvard.edu/python/',
            type: 'course',
            lang: 'EN',
          },
        ],
      },
      {
        id: 'mod-1.4',
        code: 'MOD_1.4',
        title: 'Stack de Datos en Python (NumPy, Pandas y Gráficos)',
        techs: [
          { slug: 'numpy', label: 'NumPy' },
          { slug: 'pandas', label: 'Pandas' },
          { slug: 'jupyter', label: 'Jupyter' },
        ],
        items: [
          {
            id: 'm1.4-1',
            text: 'NumPy: arrays, indexación, operaciones vectorizadas, broadcasting y matrices',
          },
          {
            id: 'm1.4-2',
            text: 'Pandas básico: `Series`, `DataFrames`, carga (`read_csv`/`read_excel`) y exploración (`head`, `info`, `describe`)',
          },
          {
            id: 'm1.4-3',
            text: 'Pandas selección: filtrado con `loc`, `iloc` y máscaras booleanas',
          },
          {
            id: 'm1.4-4',
            text: 'Pandas limpieza: nulos (`isna`, `fillna`, `dropna`), duplicados y corrección de tipos/fechas',
          },
          {
            id: 'm1.4-5',
            text: 'Pandas transformación: `groupby`, `agg`, `pivot_table`, `merge` y `concat`',
          },
          {
            id: 'm1.4-6',
            text: 'Visualización: gráficos con Matplotlib y Seaborn (líneas, barras, scatter, histogramas, boxplots)',
          },
        ],
        boss: {
          id: 'm1.4-boss',
          text: 'Limpiar un dataset real en Jupyter Notebook, responder 5 preguntas con tablas y crear 3 gráficos claros.',
        },
        resources: [
          {
            id: 'res-1.4-1',
            title: 'Kaggle Learn: Pandas',
            url: 'https://www.kaggle.com/learn/pandas',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-1.4-2',
            title: 'Kaggle Learn: Data Visualization',
            url: 'https://www.kaggle.com/learn/data-visualization',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-1.4-3',
            title: 'NumPy: Guía rápida oficial',
            url: 'https://numpy.org/doc/stable/user/quickstart.html',
            type: 'docs',
            lang: 'EN',
          },
          {
            id: 'res-1.4-4',
            title: 'Pandas: 10 minutes to pandas',
            url: 'https://pandas.pydata.org/docs/user_guide/10min.html',
            type: 'docs',
            lang: 'EN',
          },
        ],
      },
    ],
  },
  {
    id: 'block-02',
    code: 'BLOCK_02',
    title: 'Bases de Datos y Porfolio',
    subtitle: 'Durante el CBC',
    accent: 'violet',
    modules: [
      {
        id: 'mod-2.1',
        code: 'MOD_2.1',
        title: 'SQL (Bases de Datos Relacionales)',
        techs: [{ slug: 'postgresql', label: 'PostgreSQL / SQL' }],
        items: [
          {
            id: 'm2.1-1',
            text: 'Consultas base: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`, `DISTINCT`',
          },
          {
            id: 'm2.1-2',
            text: 'Agregaciones: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` con `GROUP BY` y `HAVING`',
          },
          {
            id: 'm2.1-3',
            text: 'Cruce de tablas: claves primarias/foráneas, `INNER JOIN` y `LEFT JOIN`',
          },
          {
            id: 'm2.1-4',
            text: 'Nivel intermedio: subconsultas, CTEs (`WITH`), `CASE WHEN` y funciones de ventana (`ROW_NUMBER`, `RANK`)',
          },
        ],
        boss: {
          id: 'm2.1-boss',
          text: 'Cruzar 2 o 3 tablas relacionadas (Clientes, Ventas, Productos) para calcular métricas mensuales sin ayuda.',
        },
        resources: [
          {
            id: 'res-2.1-1',
            title: 'SQLBolt (Ejercicios interactivos paso a paso)',
            url: 'https://sqlbolt.com/',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-2.1-2',
            title: 'Kaggle Learn: Intro to SQL',
            url: 'https://www.kaggle.com/learn/intro-to-sql',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-2.1-3',
            title: 'Mode SQL Tutorial (Básico a Intermedio/Avanzado)',
            url: 'https://mode.com/sql-tutorial/',
            type: 'docs',
            lang: 'EN',
          },
        ],
      },
      {
        id: 'mod-2.2',
        code: 'MOD_2.2',
        title: 'Proyectos de Porfolio + Despliegue',
        techs: [{ slug: 'streamlit', label: 'Streamlit' }],
        items: [
          {
            id: 'm2.2-1',
            text: 'Análisis Exploratorio de Datos (EDA) completo con conclusiones en lenguaje claro',
          },
          {
            id: 'm2.2-2',
            text: 'Interfaz interactiva rápida con Streamlit (filtros y gráficos)',
          },
          {
            id: 'm2.2-3',
            text: 'Documentación profesional en `README.md` con objetivos y capturas',
          },
        ],
        boss: {
          id: 'm2.2-boss',
          text: '2 proyectos terminados en GitHub (uno de negocio/datos y otro de simulación física/ciencia) con al menos uno publicado en Streamlit Cloud.',
        },
        resources: [
          {
            id: 'res-2.2-1',
            title: 'Streamlit: Documentación y Get Started',
            url: 'https://docs.streamlit.io/get-started',
            type: 'docs',
            lang: 'EN',
          },
          {
            id: 'res-2.2-2',
            title: 'Buenos Aires Data (Datasets reales de CABA)',
            url: 'https://data.buenosaires.gob.ar/',
            type: 'docs',
            lang: 'ES',
          },
          {
            id: 'res-2.2-3',
            title: 'Kaggle Datasets',
            url: 'https://www.kaggle.com/datasets',
            type: 'docs',
            lang: 'EN',
          },
        ],
      },
    ],
  },
  {
    id: 'block-03',
    code: 'BLOCK_03',
    title: 'Machine Learning e IA Aplicada',
    subtitle: 'Especialización',
    accent: 'coral',
    modules: [
      {
        id: 'mod-3.1',
        code: 'MOD_3.1',
        title: 'Machine Learning Clásico (Scikit-learn)',
        techs: [{ slug: 'scikitlearn', label: 'Scikit-learn' }],
        items: [
          {
            id: 'm3.1-1',
            text: 'Validación: Train/Validation/Test, Cross-Validation, overfitting y data leakage',
          },
          {
            id: 'm3.1-2',
            text: 'Preprocesamiento: StandardScaler, One-Hot Encoding y armado de `Pipelines`',
          },
          {
            id: 'm3.1-3',
            text: 'Modelos supervisados: Regresión Lineal/Logística, Árboles, Random Forest y Gradient Boosting (XGBoost/LightGBM)',
          },
          {
            id: 'm3.1-4',
            text: 'Modelos no supervisados: K-Means y PCA',
          },
          {
            id: 'm3.1-5',
            text: 'Métricas: RMSE/MAE (regresión); Matriz de Confusión, Precision, Recall, F1 y ROC-AUC (clasificación)',
          },
        ],
        boss: {
          id: 'm3.1-boss',
          text: 'Entrenar un modelo con `Pipeline`, comparar 3 algoritmos con la métrica correcta y justificar el ganador por escrito.',
        },
        resources: [
          {
            id: 'res-3.1-1',
            title: 'Kaggle Learn: Intro to Machine Learning',
            url: 'https://www.kaggle.com/learn/intro-to-machine-learning',
            type: 'interactive',
            lang: 'EN',
          },
          {
            id: 'res-3.1-2',
            title: 'Scikit-learn: Guía de usuario oficial',
            url: 'https://scikit-learn.org/stable/user_guide.html',
            type: 'docs',
            lang: 'EN',
          },
          {
            id: 'res-3.1-3',
            title: 'Google Machine Learning Crash Course',
            url: 'https://developers.google.com/machine-learning/crash-course',
            type: 'course',
            lang: 'EN',
          },
        ],
      },
      {
        id: 'mod-3.2',
        code: 'MOD_3.2',
        title: 'Deep Learning e IA Aplicada',
        techs: [
          { slug: 'pytorch', label: 'PyTorch' },
          { slug: 'huggingface', label: 'Hugging Face' },
        ],
        items: [
          {
            id: 'm3.2-1',
            text: 'Bases de PyTorch: tensores, `autograd` y red neuronal simple (MLP)',
          },
          {
            id: 'm3.2-2',
            text: 'Bucle de entrenamiento completo: forward pass, loss, backpropagation y optimizador',
          },
          {
            id: 'm3.2-3',
            text: 'IA Generativa en empresas: consumo de APIs de LLMs desde Python y salidas JSON estructuradas',
          },
          {
            id: 'm3.2-4',
            text: 'Embeddings y arquitectura RAG (conectar un modelo a documentos propios)',
          },
        ],
        boss: {
          id: 'm3.2-boss',
          text: 'Entrenar una red neuronal básica en PyTorch desde cero y armar una app en Streamlit con RAG sobre apuntes propios.',
        },
        resources: [
          {
            id: 'res-3.2-1',
            title: 'PyTorch: Learn the Basics (Tutorial oficial)',
            url: 'https://pytorch.org/tutorials/beginner/basics/intro.html',
            type: 'docs',
            lang: 'EN',
          },
          {
            id: 'res-3.2-2',
            title: 'Fast.ai: Practical Deep Learning for Coders',
            url: 'https://course.fast.ai/',
            type: 'course',
            lang: 'EN',
          },
          {
            id: 'res-3.2-3',
            title: 'Hugging Face: NLP & LLM Course',
            url: 'https://huggingface.co/learn',
            type: 'course',
            lang: 'EN',
          },
        ],
      },
    ],
  },
];

export function getAllModules() {
  const list = [];
  for (const block of CURRICULUM_BLOCKS) {
    for (const mod of block.modules) {
      list.push({
        ...mod,
        blockId: block.id,
        blockCode: block.code,
        blockTitle: block.title,
        blockAccent: block.accent,
      });
    }
  }
  return list;
}

export function getModuleById(moduleId) {
  return getAllModules().find((m) => m.id === moduleId) || null;
}

export function getModuleStats(mod, completedItems = {}) {
  const subTotal = mod.items.length;
  const subDone = mod.items.reduce((acc, item) => acc + (completedItems[item.id] ? 1 : 0), 0);
  const bossDone = Boolean(completedItems[mod.boss.id]);
  const total = subTotal + 1;
  const completed = subDone + (bossDone ? 1 : 0);
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const status = bossDone ? 'DOMINADO' : completed > 0 ? 'ACTIVE' : 'PENDING';

  return {
    subTotal,
    subDone,
    bossDone,
    total,
    completed,
    percent,
    status,
  };
}

export function getBlockStats(block, completedItems = {}) {
  let total = 0;
  let completed = 0;
  let masteredModules = 0;

  for (const mod of block.modules) {
    const s = getModuleStats(mod, completedItems);
    total += s.total;
    completed += s.completed;
    if (s.bossDone) masteredModules += 1;
  }

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    percent,
    masteredModules,
    totalModules: block.modules.length,
  };
}

export function getGlobalStats(completedItems = {}) {
  let total = 0;
  let completed = 0;
  let masteredModules = 0;
  let totalModules = 0;

  for (const block of CURRICULUM_BLOCKS) {
    const bs = getBlockStats(block, completedItems);
    total += bs.total;
    completed += bs.completed;
    masteredModules += bs.masteredModules;
    totalModules += bs.totalModules;
  }

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const exactPercent = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';

  return {
    total,
    completed,
    percent,
    exactPercent,
    masteredModules,
    totalModules,
  };
}

export function findNextPendingItem(completedItems = {}) {
  for (const block of CURRICULUM_BLOCKS) {
    for (const mod of block.modules) {
      for (const item of mod.items) {
        if (!completedItems[item.id]) {
          return {
            blockId: block.id,
            blockCode: block.code,
            blockTitle: block.title,
            moduleId: mod.id,
            moduleCode: mod.code,
            moduleTitle: mod.title,
            itemId: item.id,
            itemText: item.text,
            isBoss: false,
          };
        }
      }
      if (!completedItems[mod.boss.id]) {
        return {
          blockId: block.id,
          blockCode: block.code,
          blockTitle: block.title,
          moduleId: mod.id,
          moduleCode: mod.code,
          moduleTitle: mod.title,
          itemId: mod.boss.id,
          itemText: mod.boss.text,
          isBoss: true,
        };
      }
    }
  }
  return null;
}
