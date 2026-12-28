// PySpark & Databricks Cheatsheet — card details for the PySpark page
// "example" uses String.raw, so backslashes (\n, \d) stay exactly as typed. Text with a
// backtick or ${ needs a normal template literal instead. §c§ … §/c§ marks inline code.

window.CARD_DATA = Object.assign(window.CARD_DATA || {}, {

// ── imports ─────────────────────────────────────────────────────
"imports::core imports": {
  summary: "The usual imports for a PySpark job. §c§SparkSession§/c§ is the entry point to Spark SQL. §c§functions as F§/c§ gives access to all built-in column functions. §c§Window§/c§ enables window (analytic) functions. The §c§types§/c§ wildcard pulls in all schema types.",
  when_to_use: "Put these at the top of every PySpark script or notebook. Import §c§F§/c§ aliased so all function calls are clearly namespaced as §c§F.col()§/c§, §c§F.sum()§/c§, etc., avoiding ambiguity with Python builtins.",
  gotchas: [
    "Never do §c§from pyspark.sql.functions import *§/c§ — it shadows Python builtins like §c§sum§/c§, §c§min§/c§, §c§max§/c§, §c§round§/c§",
    "Always alias as §c§F§/c§: using bare function names makes it unclear whether you're calling a PySpark or Python function"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/index.html",
  example: String.raw`from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql import Window
from pyspark.sql.types import *

# All built-in functions are now accessed as F.*
df.select(F.col("name"), F.upper(F.col("city")))`
},
"imports::common types": {
  summary: "PySpark's type system maps directly to Spark SQL types and is used when defining explicit schemas or declaring UDF return types. §c§StructType§/c§ defines a row schema, §c§StructField§/c§ defines each column, and the primitive types (§c§StringType§/c§, §c§IntegerType§/c§, etc.) map to their SQL equivalents.",
  when_to_use: "Use explicit types when reading CSV/JSON with §c§inferSchema=False§/c§ for performance, when defining UDF return types, or when building schemas programmatically to avoid schema inference surprises in production pipelines.",
  gotchas: [
    "§c§IntegerType()§/c§ is 32-bit — use §c§LongType()§/c§ for large IDs or Unix timestamps to avoid overflow",
    "Type instances require parentheses: §c§StringType()§/c§ not §c§StringType§/c§",
    "Use §c§DecimalType(18, 2)§/c§ for money — §c§DoubleType§/c§ and §c§FloatType§/c§ can't store most decimal amounts exactly",
    "§c§TimestampType§/c§ is a point in time, shown in the session time zone. §c§TimestampNTZType§/c§ stores the date and time exactly as written, with no time zone"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/data_types.html",
  example: String.raw`from pyspark.sql.types import StructType, StructField, StringType, LongType, DoubleType

schema = StructType([
    StructField("user_id",  LongType(),   nullable=False),
    StructField("name",     StringType(), nullable=True),
    StructField("balance",  DoubleType(), nullable=True),
])

df = spark.read.schema(schema).csv("s3://bucket/users/", header=True)`
},
"imports::ml pipelines": {
  summary: "§c§pyspark.ml§/c§ is Spark's machine learning library for DataFrames. A §c§Pipeline§/c§ chains the preparation steps and the model, so training and prediction always run the same steps. §c§VectorAssembler§/c§ puts the feature columns into the single vector column every algorithm expects.",
  when_to_use: "Use §c§Pipeline§/c§ whenever you have more than one preprocessing step to ensure fit/transform consistency between training and inference. Use §c§VectorAssembler§/c§ as the final step before any ML estimator.",
  gotchas: [
    "ML pipelines must be fit on training data only — never the full dataset — to avoid data leakage",
    "The old RDD-based library, §c§pyspark.mllib§/c§, only gets bug fixes — use §c§pyspark.ml§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/ml-pipeline.html",
  example: String.raw`from pyspark.ml import Pipeline
from pyspark.ml.feature import VectorAssembler, StandardScaler
from pyspark.ml.classification import RandomForestClassifier

assembler = VectorAssembler(
    inputCols=["age", "salary", "tenure"], outputCol="features")
scaler = StandardScaler(inputCol="features", outputCol="scaled_features")
rf = RandomForestClassifier(featuresCol="scaled_features", labelCol="churn")

pipeline = Pipeline(stages=[assembler, scaler, rf])
model = pipeline.fit(train_df)
predictions = model.transform(test_df)`
},

// ── sparksession ────────────────────────────────────────────────
"sparksession::create or get a session": {
  summary: "§c§SparkSession§/c§ is the unified entry point for Spark SQL, DataFrame, and Dataset APIs, introduced in Spark 2.0 to replace §c§SQLContext§/c§ and §c§HiveContext§/c§. §c§getOrCreate()§/c§ returns an existing session if one is active, making it safe to call multiple times in the same process.",
  when_to_use: "Use §c§getOrCreate()§/c§ in scripts and libraries so they work both standalone and inside an existing session (e.g. Databricks notebooks where §c§spark§/c§ is pre-initialised). In Databricks, never create a new session — just use the pre-existing §c§spark§/c§ variable.",
  gotchas: [
    "In Databricks, §c§spark§/c§ is pre-initialised — calling §c§SparkSession.builder...getOrCreate()§/c§ returns it; no new session is created",
    "§c§local[*]§/c§ uses all available CPU cores for local mode; for cluster mode remove the §c§.master()§/c§ call entirely",
    "§c§spark.sparkContext§/c§ and RDDs don't work over Spark Connect, which also covers Databricks serverless compute and standard (shared) access mode"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.SparkSession.html",
  example: String.raw`from pyspark.sql import SparkSession

spark = (SparkSession
    .builder
    .appName("ETL Pipeline")
    .config("spark.sql.shuffle.partitions", "200")
    .config("spark.sql.adaptive.enabled", "true")
    .getOrCreate())

# Confirm session
print(spark.version)

# RDD API entry point (not available over Spark Connect)
sc = spark.sparkContext`
},
"sparksession::useful config": {
  summary: "§c§spark.conf.set/get§/c§ allows runtime configuration changes without restarting the session. Key configs include §c§spark.sql.shuffle.partitions§/c§ (default 200, often too high for small datasets), §c§spark.sql.adaptive.enabled§/c§ (AQE — on by default since Spark 3.2, auto-tunes partitions at runtime), and §c§spark.sql.autoBroadcastJoinThreshold§/c§. Since Spark 4.0, §c§spark.sql.ansi.enabled§/c§ defaults to §c§true§/c§ — invalid casts and numeric overflow now raise errors instead of returning NULL.",
  when_to_use: "Tune §c§shuffle.partitions§/c§ to 2–3× the number of cores for your cluster. Reduce it for small datasets to avoid task overhead. On Databricks you can set it to §c§auto§/c§; open-source Spark needs a positive number, and AQE then merges small partitions for you.",
  gotchas: [
    "Some configs (like §c§spark.executor.memory§/c§) cannot be changed at runtime — they must be set before session creation",
    "AQE (§c§spark.sql.adaptive.enabled§/c§) is enabled by default since Spark 3.2 — don't disable it without a good reason",
    "Spark 4.0 turns on ANSI mode by default: set §c§spark.sql.ansi.enabled=false§/c§ only as a temporary migration escape hatch, not a permanent setting"
  ],
  doc: "https://spark.apache.org/docs/latest/configuration.html#runtime-sql-configuration",
  example: String.raw`# Tune for a medium-sized cluster
spark.conf.set("spark.sql.shuffle.partitions", "64")
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")

# Spark 4.0: ANSI mode is ON by default (strict casts, overflow errors)
print(spark.conf.get("spark.sql.ansi.enabled"))  # "true" on Spark 4.0+

# Read back to confirm
print(spark.conf.get("spark.sql.shuffle.partitions"))

# Stop the session cleanly when done (standalone scripts only)
spark.stop()`
},
"sparksession::spark connect": {
  summary: "Spark Connect (GA in Spark 4.0) is a client-server protocol that decouples your application from the Spark driver. The client builds an unresolved logical plan and sends it over gRPC to a remote Spark cluster. The thin client §c§pyspark-client§/c§ is about 1.5 MB (vs about 355 MB for full PySpark) and needs no local JVM — install with §c§pip install pyspark-client§/c§. Connect from IDEs, notebooks, or apps via a connection string.",
  when_to_use: "Use Spark Connect for new applications that embed Spark from a lightweight client (IDE, web service, thin container), for multi-language access (Go/Rust/Swift clients exist), or when you want to decouple app lifecycle from the cluster. On Databricks, Databricks Connect is built on Spark Connect.",
  gotchas: [
    "Not every RDD-level or §c§SparkContext§/c§ API is available over Connect — it targets the DataFrame/SQL API. Code using §c§spark.sparkContext§/c§ internals may not port",
    "Requires Spark 4.0+ server; the client and server minor versions should be compatible",
    "A remote session is created with §c§SparkSession.builder.remote('sc://host:port')§/c§ rather than §c§.master()§/c§",
    "Mistakes such as a wrong column name only show up when the query runs or you read §c§df.schema§/c§, because the client doesn't check the plan itself"
  ],
  doc: "https://spark.apache.org/docs/latest/spark-connect-overview.html",
  example: String.raw`# Thin client install (no JVM):  pip install pyspark-client

from pyspark.sql import SparkSession

# Connect to a remote Spark cluster over gRPC
spark = (SparkSession.builder
         .remote("sc://spark-host:15002")
         .getOrCreate())

# From here the DataFrame API is identical to classic PySpark
df = spark.read.table("sales")
(df.groupBy("region")
   .agg({"revenue": "sum"})
   .show())

# Databricks: Databricks Connect is built on Spark Connect
# from databricks.connect import DatabricksSession
# spark = DatabricksSession.builder.remote(
#     host=..., token=..., cluster_id=...).getOrCreate()`
},

// ── creating dataframes ─────────────────────────────────────────
"creating dataframes::from python data": {
  summary: "§c§spark.createDataFrame()§/c§ creates a DataFrame from local Python data structures. It accepts lists of tuples, lists of dicts, Pandas DataFrames, and RDDs. When passing tuples, provide a §c§schema§/c§ list or §c§StructType§/c§. When passing dicts, column names are inferred from keys.",
  when_to_use: "Use for unit testing, small lookup tables, or quick exploration. For any serious data volume, read from a file or table instead — §c§createDataFrame§/c§ collects data on the driver before distributing it.",
  gotchas: [
    "All data passes through the driver node first — never use this for large datasets",
    "When converting from Pandas, be aware of type mapping: Pandas §c§object§/c§ becomes §c§StringType§/c§, §c§int64§/c§ becomes §c§LongType§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.SparkSession.createDataFrame.html",
  example: String.raw`# From tuples — schema as column names
df = spark.createDataFrame(
    [(1, "Alice", 30), (2, "Bob", 25)],
    schema=["id", "name", "age"])

# From dicts — schema inferred from keys
df = spark.createDataFrame([
    {"id": 1, "name": "Alice", "score": 98.5},
    {"id": 2, "name": "Bob",   "score": 87.0},
])

# From Pandas
import pandas as pd
pdf = pd.DataFrame({"a": [1, 2], "b": ["x", "y"]})
df = spark.createDataFrame(pdf)`
},
"creating dataframes::from files": {
  summary: "§c§spark.read§/c§ is a §c§DataFrameReader§/c§ that loads data from external storage. Built-in formats include CSV, JSON (one object per line), Parquet, ORC, text and, since Spark 4.0, XML. Parquet is the recommended format for analytics — it is columnar, compressed, and stores schema. §c§inferSchema=True§/c§ on CSV triggers a full scan to determine types.",
  when_to_use: "Prefer Parquet or Delta for all internal data. Use CSV/JSON only for ingesting raw external data. Always provide an explicit schema in production to avoid inferSchema scans and schema drift.",
  gotchas: [
    "§c§inferSchema=True§/c§ on CSV reads the entire file twice — use explicit schema in production",
    "The JSON reader expects one object (or one array) per line. For a pretty-printed file that spans several lines, add §c§.option('multiLine', True)§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/sql-data-sources.html",
  see: ["c-volumes", "c-autoloader"],
  example: String.raw`# Parquet — preferred format
df = spark.read.parquet("s3://bucket/events/year=2024/")

# CSV with explicit schema (production-safe)
from pyspark.sql.types import StructType, StructField, StringType, DoubleType
schema = StructType([
    StructField("user_id", StringType(), True),
    StructField("amount",  DoubleType(), True),
])
df = spark.read.schema(schema).option("header", "true").csv("s3://bucket/raw/")

# JSON (newline-delimited)
df = spark.read.json("s3://bucket/events/*.json")

# XML: one row per <order> element (Spark 4.0+)
df = spark.read.xml("s3://bucket/orders.xml", rowTag="order")`
},
"creating dataframes::define a schema": {
  summary: "§c§StructType§/c§ defines the schema of a DataFrame as an ordered list of §c§StructField§/c§ objects. Each field has a name, data type, and nullability flag. Anywhere a schema is accepted you can also pass a DDL string such as §c§\"id INT, name STRING\"§/c§. Schemas can be nested — a §c§StructField§/c§ can itself contain a §c§StructType§/c§, §c§ArrayType§/c§, or §c§MapType§/c§.",
  when_to_use: "Define explicit schemas for all production CSV/JSON ingestion, UDF return types, and §c§createDataFrame§/c§ calls. This prevents inferSchema scans, protects against upstream schema changes, and makes pipeline intent explicit.",
  gotchas: [
    "§c§createDataFrame()§/c§ rejects nulls in a §c§nullable=False§/c§ column, but file readers ignore the flag and treat every column as nullable",
    "Column name matching during reads is case-insensitive by default — set §c§spark.sql.caseSensitive=true§/c§ if you need strict matching"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.types.StructType.html",
  example: String.raw`from pyspark.sql.types import (
    StructType, StructField,
    StringType, LongType, DoubleType, ArrayType, TimestampType)

# Nested schema with an array field
schema = StructType([
    StructField("order_id",   LongType(),   nullable=False),
    StructField("customer_id",LongType(),   nullable=False),
    StructField("placed_at",  TimestampType(), nullable=True),
    StructField("items", ArrayType(StructType([
        StructField("sku",      StringType(), True),
        StructField("quantity", LongType(),   True),
        StructField("price",    DoubleType(), True),
    ])), nullable=True),
])

df = spark.read.schema(schema).json("s3://bucket/orders/")

# The same idea as a DDL string: shorter to write and read
ddl = """order_id BIGINT, customer_id BIGINT, placed_at TIMESTAMP,
         items ARRAY<STRUCT<sku: STRING, quantity: BIGINT, price: DOUBLE>>"""
df = spark.read.schema(ddl).json("s3://bucket/orders/")`
},

// ── inspect & transform ─────────────────────────────────────────
"inspect & transform::inspect": {
  summary: "§c§show()§/c§ prints a formatted table to stdout (truncating long values by default). §c§printSchema()§/c§ prints the tree-structured schema with types and nullability. §c§describe()§/c§ computes count, mean, stddev, min, max for numeric columns — similar to Pandas §c§describe()§/c§. §c§summary()§/c§ adds percentiles.",
  when_to_use: "Use §c§printSchema()§/c§ immediately after reading any new dataset to verify types. Use §c§describe()§/c§/§c§summary()§/c§ for quick data quality checks. In Databricks prefer §c§display(df)§/c§ over §c§show()§/c§ for richer output.",
  gotchas: [
    "§c§count()§/c§ triggers a full scan — avoid calling it repeatedly; cache the DataFrame first if you need multiple actions",
    "§c§show()§/c§ truncates strings at 20 characters by default — use §c§show(truncate=False)§/c§ or §c§show(truncate=50)§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.html",
  see: ["c-display"],
  example: String.raw`# Schema and shape
df.printSchema()
print(f"Rows: {df.count():,}  Cols: {len(df.columns)}")

# Quick stats on all numeric columns
df.describe("price", "quantity", "discount").show()

# View with no truncation
df.show(10, truncate=False)

# Check nulls per column
from pyspark.sql import functions as F
df.select([
    F.count(F.when(F.isnull(c), c)).alias(c)
    for c in df.columns
]).show()`
},
"inspect & transform::select & filter": {
  summary: "§c§select()§/c§ projects a subset of columns (equivalent to SQL §c§SELECT§/c§). §c§filter()§/c§ and §c§where()§/c§ are aliases for row filtering (equivalent to SQL §c§WHERE§/c§). Both accept column expressions or SQL strings. Multiple conditions use §c§&§/c§ (AND), §c§|§/c§ (OR), §c§~§/c§ (NOT) — not Python §c§and/or/not§/c§.",
  when_to_use: "Always select only the columns you need early in a pipeline — Parquet's columnar format means unneeded columns are never read. Use §c§F.col()§/c§ over §c§df.colname§/c§ to avoid ambiguity after joins where both DataFrames share a column name.",
  gotchas: [
    "Boolean conditions must be wrapped in parentheses: §c§(F.col('a') > 1) & (F.col('b') < 5)§/c§ — missing parens cause Python operator precedence bugs",
    "Using Python §c§and§/c§/§c§or§/c§ instead of §c§&§/c§/§c§|§/c§ raises a §c§ValueError§/c§ — Spark columns cannot be evaluated as Python booleans"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.select.html",
  example: String.raw`from pyspark.sql import functions as F

# Project specific columns with expressions
df.select(
    F.col("user_id"),
    F.col("email"),
    F.upper(F.col("country")).alias("country_upper")
)

# Multiple filter conditions (parentheses required!)
df.filter(
    (F.col("age") >= 18) &
    (F.col("status") == "active") &
    (F.col("country").isin("US", "GB", "CA"))
)

# SQL string style (useful for complex expressions)
df.where("price > 100 AND category = 'electronics'")`
},
"inspect & transform::add, rename & drop columns": {
  summary: "§c§withColumn()§/c§ adds a new column or replaces an existing one with an expression — it returns a new DataFrame (DataFrames are immutable). §c§withColumns()§/c§ adds several in one step. §c§withColumnRenamed()§/c§ renames one column and §c§withColumnsRenamed()§/c§ takes a dict. §c§drop()§/c§ removes one or more columns. §c§cast()§/c§ changes a column's data type.",
  when_to_use: "Chain multiple §c§withColumn()§/c§ calls for readability, but be aware that each call creates a new query plan node. To add many columns at once, use one §c§withColumns({...})§/c§ or §c§select()§/c§ instead.",
  gotchas: [
    "If a column name passed to §c§withColumn()§/c§ already exists, the column is silently replaced — no error is raised",
    "Dozens of chained §c§withColumn()§/c§ calls, for example in a loop, make the query plan huge and slow to analyse — use one §c§withColumns({...})§/c§ or §c§select()§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.withColumns.html",
  example: String.raw`from pyspark.sql import functions as F
from pyspark.sql.types import IntegerType

df = (df
    # Add a new computed column
    .withColumn("revenue", F.col("price") * F.col("quantity"))
    # Add a conditional column
    .withColumn("tier",
        F.when(F.col("revenue") > 1000, "platinum")
         .when(F.col("revenue") > 500,  "gold")
         .otherwise("standard"))
    # Type cast
    .withColumn("year", F.col("year").cast(IntegerType()))
    # Rename
    .withColumnRenamed("ts", "event_timestamp")
    # Drop unneeded columns
    .drop("raw_payload", "internal_flag")
)

# Several columns in one step (faster to plan than a long chain)
df = df.withColumns({
    "revenue_k": F.round(F.col("revenue") / 1000, 1),
    "is_large":  F.col("quantity") >= 100,
})
df = df.withColumnsRenamed({"tier": "customer_tier", "year": "order_year"})`
},

// ── column functions (f.*) ──────────────────────────────────────
"column functions (f.*)::strings": {
  summary: "PySpark's string functions mirror SQL string functions and operate element-wise on column values. They return a new §c§Column§/c§ expression. Key functions: §c§upper/lower§/c§ for case conversion, §c§trim§/c§ variants for whitespace, §c§split§/c§ returns an §c§ArrayType§/c§, §c§regexp_replace/extract§/c§ for regex operations.",
  when_to_use: "Use these in §c§withColumn()§/c§ or §c§select()§/c§ for data cleaning and normalisation. §c§regexp_replace§/c§ is ideal for masking PII. §c§split§/c§ followed by §c§explode§/c§ is the standard pattern to unnest delimited fields.",
  gotchas: [
    "§c§split()§/c§ returns an §c§ArrayType§/c§ column — access elements with §c§F.col('arr')[0]§/c§ or use §c§explode()§/c§",
    "§c§regexp_extract()§/c§ returns an empty string (not null) when no match is found — check with §c§F.when(F.col('x') == '', None)§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/functions.html#string-functions",
  example: String.raw`from pyspark.sql import functions as F

df = (df
    # Normalise
    .withColumn("email", F.lower(F.trim(F.col("email"))))
    # Extract domain from email
    .withColumn("domain",
        F.regexp_extract(F.col("email"), r"@(.+)$", 1))
    # Mask phone number
    .withColumn("phone_masked",
        F.regexp_replace(F.col("phone"), r"\d{4}$", "****"))
    # Split tags string into array
    .withColumn("tag_array",
        F.split(F.col("tags"), ","))
    # Concatenate columns
    .withColumn("full_name",
        F.concat_ws(" ", F.col("first_name"), F.col("last_name")))
)`
},
"column functions (f.*)::dates & times": {
  summary: "PySpark's date/time functions work on §c§DateType§/c§ and §c§TimestampType§/c§ columns. §c§to_date()§/c§ and §c§to_timestamp()§/c§ parse strings using Spark's datetime patterns (close to Java's §c§DateTimeFormatter§/c§). §c§datediff()§/c§ returns integer days. §c§date_format()§/c§ formats to any pattern string.",
  when_to_use: "Use §c§to_date()§/c§/§c§to_timestamp()§/c§ immediately on ingestion to ensure correct typing. Use §c§year()§/c§/§c§month()§/c§/§c§dayofmonth()§/c§ for partitioning and time-based aggregations.",
  gotchas: [
    "Format strings use Java patterns, not Python's §c§strftime§/c§: §c§yyyy-MM-dd§/c§ not §c§%Y-%m-%d§/c§",
    "§c§current_timestamp()§/c§ is fixed when the query starts, so every row in one query gets the same value",
    "With ANSI mode on (the default since Spark 4.0), §c§to_date()§/c§ and §c§to_timestamp()§/c§ fail the whole query on text they can't parse. §c§F.try_to_timestamp()§/c§ returns §c§NULL§/c§ instead"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/functions.html#date-and-timestamp-functions",
  example: String.raw`from pyspark.sql import functions as F

df = (df
    # Parse string to date (Java format pattern)
    .withColumn("order_date",
        F.to_date(F.col("order_date_str"), "yyyy-MM-dd"))
    # Parse string to timestamp
    .withColumn("created_at",
        F.to_timestamp(F.col("created_str"), "yyyy-MM-dd HH:mm:ss"))
    # Days since order
    .withColumn("days_since_order",
        F.datediff(F.current_date(), F.col("order_date")))
    # Extract year/month for partitioning
    .withColumn("year",  F.year(F.col("order_date")))
    .withColumn("month", F.month(F.col("order_date")))
    # Format for display
    .withColumn("month_label",
        F.date_format(F.col("order_date"), "MMM yyyy"))
    # Bad text becomes NULL instead of an error
    .withColumn("shipped_at",
        F.try_to_timestamp(F.col("shipped_str"), F.lit("yyyy-MM-dd")))
)`
},
"column functions (f.*)::math & conditions": {
  summary: "§c§F.when(condition, value).otherwise(value)§/c§ is PySpark's vectorised if/else — equivalent to SQL §c§CASE WHEN§/c§. §c§F.coalesce()§/c§ returns the first non-null value across columns. §c§F.lit()§/c§ creates a literal constant column. Math functions (§c§round§/c§, §c§abs§/c§, §c§pow§/c§) operate element-wise.",
  when_to_use: "Use §c§when().otherwise()§/c§ for all conditional column logic — never use Python §c§if§/c§ in a DataFrame context. Chain multiple §c§.when()§/c§ calls for multi-branch conditions. Use §c§coalesce()§/c§ for null-safe fallback logic across columns.",
  gotchas: [
    "Omitting §c§.otherwise()§/c§ from a §c§when()§/c§ chain returns §c§null§/c§ for unmatched rows — always be explicit",
    "§c§F.round()§/c§ rounds halves away from zero (§c§2.5§/c§ → §c§3§/c§). For banker's rounding (half to even, §c§2.5§/c§ → §c§2§/c§), use §c§F.bround()§/c§",
    "Dividing by zero is an error in ANSI mode (the default since Spark 4.0). Use §c§F.try_divide(a, b)§/c§ to get §c§NULL§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/functions.html#conditional-functions",
  example: String.raw`from pyspark.sql import functions as F

df = (df
    # Multi-branch conditional
    .withColumn("risk_tier",
        F.when(F.col("score") >= 750, "low")
         .when(F.col("score") >= 650, "medium")
         .when(F.col("score") >= 500, "high")
         .otherwise("very_high"))
    # Null-safe fallback
    .withColumn("effective_price",
        F.coalesce(F.col("sale_price"), F.col("list_price"), F.lit(0.0)))
    # Math
    .withColumn("price_rounded", F.round(F.col("price"), 2))
    .withColumn("discount_pct",
        F.round(F.col("discount") / F.col("list_price") * F.lit(100), 1))
    # NULL instead of a divide-by-zero error
    .withColumn("unit_price", F.try_divide(F.col("price"), F.col("units")))
)`
},
"column functions (f.*)::aggregates": {
  summary: "Aggregate functions reduce a group of rows to a single value. They are used inside §c§groupBy().agg()§/c§ or as window functions with §c§.over()§/c§. §c§collect_list()§/c§ returns all values as an array (preserving duplicates); §c§collect_set()§/c§ returns unique values. §c§max_by(x, y)§/c§ returns the §c§x§/c§ of the row with the highest §c§y§/c§. §c§listagg()§/c§ (Spark 4.0) joins values into one string. §c§approx_count_distinct()§/c§ uses HyperLogLog for scalable cardinality estimation.",
  when_to_use: "Use §c§approx_count_distinct()§/c§ instead of §c§countDistinct()§/c§ on large datasets — it's O(1) memory vs O(n) and typically within 5% accuracy. Use §c§collect_list()§/c§ to pivot row values into arrays within a group.",
  gotchas: [
    "§c§collect_list()§/c§ and §c§collect_set()§/c§ collect all data for a group onto a single executor — can cause OOM on high-cardinality groups",
    "§c§count('*')§/c§ counts all rows including nulls; §c§count('col')§/c§ counts only non-null values in that column"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/functions.html#aggregate-functions",
  example: String.raw`from pyspark.sql import functions as F

(df.groupBy("department", "month")
   .agg(
       F.count("*").alias("total_orders"),
       F.countDistinct("customer_id").alias("unique_customers"),
       F.approx_count_distinct("session_id").alias("approx_sessions"),
       F.sum("revenue").alias("total_revenue"),
       F.avg("order_value").alias("avg_order_value"),
       F.percentile_approx("order_value", 0.5).alias("median_order"),
       F.collect_set("country").alias("countries"),
       F.max_by("customer_id", "order_value").alias("top_customer"),
   )
   .orderBy(F.desc("total_revenue"))
)`
},
"column functions (f.*)::arrays & maps": {
  summary: "§c§explode()§/c§ transforms one row with an array into multiple rows (one per element) — the inverse of §c§collect_list()§/c§. §c§explode_outer()§/c§ preserves rows with null/empty arrays (returning null). §c§posexplode()§/c§ also returns the element's index. §c§array_contains()§/c§ and §c§size()§/c§ work on array columns. §c§transform()§/c§ and §c§filter()§/c§ change an array in place, without exploding it.",
  when_to_use: "Use §c§explode()§/c§ to unnest nested data (e.g. JSON arrays, collected lists). Use §c§explode_outer()§/c§ in ETL pipelines where you cannot afford to silently drop rows with empty arrays.",
  gotchas: [
    "§c§explode()§/c§ silently drops rows where the array is null or empty — use §c§explode_outer()§/c§ if you need to preserve them",
    "Exploding a large array column can cause severe data skew if array sizes vary widely — monitor task duration in the Spark UI"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/functions.html#collection-functions",
  example: String.raw`from pyspark.sql import functions as F

# Unnest an array of items per order
line_items_df = (orders_df
    .select("order_id", "customer_id",
            F.explode("items").alias("item"))
    .select("order_id", "customer_id",
            F.col("item.sku").alias("sku"),
            F.col("item.quantity").alias("qty"),
            F.col("item.price").alias("price"))
)

# Filter rows where array contains a value
df.filter(F.array_contains(F.col("tags"), "premium"))

# Change or filter the elements without exploding the array
df.select(
    F.transform("tags", lambda t: F.upper(t)).alias("tags_upper"),
    F.filter("tags", lambda t: t.startswith("p")).alias("p_tags"),
)

# Map operations
df.select(
    F.map_keys(F.col("metadata")).alias("meta_keys"),
    F.col("metadata")["source"].alias("source"),
)`
},

// ── your own functions ──────────────────────────────────────────
"your own functions::python udfs": {
  summary: "A UDF (user-defined function) runs your own Python function on every row. Each value travels from Spark to a Python process and back, which makes UDFs slower than the built-in §c§F.*§/c§ functions. Arrow makes that transfer much cheaper: pass §c§useArrow=True§/c§ (Spark 3.5+), or do nothing on open-source Spark 4.2+, where it's the default.",
  when_to_use: "Look for a built-in function first — Spark can optimise those. Use a UDF for logic you can't express with §c§F.*§/c§, such as calling a Python library. For numeric work on large data, use a pandas or Arrow UDF instead.",
  gotchas: [
    "The optimiser can't see inside a UDF, so it can't push filters past it or simplify it",
    "Values can be §c§None§/c§: handle that case or the job fails",
    "If the function returns the wrong type (say, text where §c§double§/c§ is declared), a classic UDF silently gives §c§NULL§/c§. With Arrow the same mistake raises an error, so code can start failing after an upgrade to Spark 4.2",
    "A UDF can't use §c§spark§/c§ or other DataFrames — join or broadcast the data it needs"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.functions.udf.html",
  example: String.raw`from pyspark.sql import functions as F

df = spark.createDataFrame(
    [(" ada lovelace ",), ("GRACE hopper",), (None,)], ["name"])

@F.udf("string")
def clean(name):
    return name.strip().title() if name else None

df.select(clean("name").alias("name")).show()
# +------------+
# |        name|
# +------------+
# |Ada Lovelace|
# |Grace Hopper|
# |        NULL|
# +------------+

# The same result with built-in functions: faster, so prefer this
df.select(F.initcap(F.trim("name")).alias("name")).show()

# Use the UDF from SQL
spark.udf.register("clean", clean)
df.createOrReplaceTempView("people")
spark.sql("SELECT clean(name) AS name FROM people WHERE name IS NOT NULL").show()

# Arrow transfer for one UDF (Spark 3.5+; the default from 4.2)
@F.udf("int", useArrow=True)
def name_length(name):
    return len(name) if name else 0

df.select(name_length("name").alias("n")).show()

# Go back to the classic transfer if an upgrade breaks something
spark.conf.set("spark.sql.execution.pythonUDF.arrow.enabled", "false")`
},
"your own functions::pandas & arrow udfs": {
  summary: "These UDFs get a whole batch of values at once instead of one row at a time, so NumPy, pandas or Arrow does the loop at full speed. §c§pandas_udf§/c§ works on pandas Series. §c§arrow_udf§/c§ (Spark 4.1) works on Arrow arrays directly and skips the conversion to pandas. §c§applyInPandas()§/c§ hands your function one complete group.",
  when_to_use: "Use §c§pandas_udf§/c§ for numeric or text work that pandas already does well, and for scoring rows with a model. Pick §c§arrow_udf§/c§ when you don't need pandas. Use §c§applyInPandas()§/c§ when you need all rows of a group together, such as fitting one model per shop.",
  gotchas: [
    "§c§pandas§/c§ and §c§pyarrow§/c§ must be installed on every worker (Databricks Runtime includes both). Spark 4.3 still warns that pandas 3 is not fully supported — stay on pandas 2 for now",
    "A scalar UDF must return exactly as many values as it received",
    "§c§applyInPandas()§/c§ loads a whole group into memory — one very large group can crash the worker",
    "§c§arrow_udf§/c§ needs Spark 4.1+ (Databricks Runtime 18 LTS). Use §c§pandas_udf§/c§ on older versions",
    "The type hints are not decoration: Spark uses them to decide how to call the function"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/tutorial/sql/arrow_pandas.html",
  example: String.raw`from pyspark.sql import functions as F
import pandas as pd
import pyarrow as pa
import pyarrow.compute as pc

df = spark.createDataFrame(
    [("north", 10.0), ("north", 30.0), ("south", 5.0)],
    "shop string, price double")

# pandas UDF: a batch of values in, a batch of the same length out
@F.pandas_udf("double")
def with_tax(price: pd.Series) -> pd.Series:
    return (price * 1.2).round(2)

df.withColumn("gross", with_tax("price")).show()
# +-----+-----+-----+
# | shop|price|gross|
# +-----+-----+-----+
# |north| 10.0| 12.0|
# |north| 30.0| 36.0|
# |south|  5.0|  6.0|
# +-----+-----+-----+

# Arrow UDF: the same without pandas (Spark 4.1+)
@F.arrow_udf("double")
def with_tax_arrow(price: pa.Array) -> pa.Array:
    return pc.round(pc.multiply(price, 1.2), 2)

df.withColumn("gross", with_tax_arrow("price")).show()

# One pandas DataFrame per group in, one DataFrame out
def share_of_shop(group: pd.DataFrame) -> pd.DataFrame:
    group["share"] = group["price"] / group["price"].sum()
    return group

(df.groupBy("shop")
   .applyInPandas(share_of_shop, "shop string, price double, share double")
   .orderBy("shop", "price")
   .show())
# +-----+-----+-----+
# | shop|price|share|
# +-----+-----+-----+
# |north| 10.0| 0.25|
# |north| 30.0| 0.75|
# |south|  5.0|  1.0|
# +-----+-----+-----+`
},
"your own functions::python udtfs": {
  summary: "Python UDTFs (User-Defined Table Functions, Spark 3.5+) return multiple rows and columns per input row — unlike scalar UDFs which return one value. Define a class with an §c§eval()§/c§ method that §c§yield§/c§s tuples, decorate with §c§@udtf§/c§ (or register for SQL), and call it with §c§LATERAL§/c§ in SQL or directly in Python. Polymorphic UDTFs (Spark 4.0+) can return different schemas depending on input.",
  when_to_use: "Use a UDTF to explode/expand one row into many — parsing a document into tokens, fanning out a nested structure, generating rows from a range, or emitting variable-length output. It replaces awkward §c§explode()§/c§ + UDF combinations for complex row-generating logic.",
  gotchas: [
    "Requires Spark 3.5+; needs a §c§returnType§/c§ (a §c§StructType§/c§ or DDL string) unless you define §c§analyze()§/c§ for a polymorphic schema (Spark 4.0+)",
    "Like scalar UDFs, UDTFs run Python per input row — prefer built-in functions (§c§explode§/c§, §c§inline§/c§, §c§posexplode§/c§) when they suffice",
    "For large batches, §c§@arrow_udtf§/c§ (Spark 4.1) works on whole Arrow batches instead of single rows"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/tutorial/sql/python_udtf.html",
  example: String.raw`from pyspark.sql.functions import lit, udtf

# A UDTF that splits a string into (word, length) rows
@udtf(returnType="word: string, length: int")
class SplitWords:
    def eval(self, text: str):
        for w in (text or "").split():
            yield (w, len(w))

# Call directly in Python
SplitWords(lit("the quick brown fox")).show()
# +-----+------+
# | word|length|
# +-----+------+
# |  the|     3|  ...

# Register and use in SQL with LATERAL
spark.udtf.register("split_words", SplitWords)
spark.sql("""
    SELECT t.word, t.length
    FROM docs, LATERAL split_words(docs.body) AS t
""")`
},

// ── groupby & windows ───────────────────────────────────────────
"groupby & windows::groupby & pivot": {
  summary: "§c§groupBy()§/c§ groups rows by one or more column values and returns a §c§GroupedData§/c§ object. Call §c§.agg()§/c§ on it with named aggregate expressions, or call shorthand methods like §c§.count()§/c§, §c§.sum()§/c§, §c§.mean()§/c§. §c§.pivot()§/c§ rotates distinct values of a column into new columns (like Excel pivot tables).",
  when_to_use: "Use §c§.agg()§/c§ with §c§.alias()§/c§ for readable output column names. Use §c§.pivot()§/c§ to reshape narrow data into wide format for reporting — but specify the pivot values explicitly to avoid a full scan for distinct values.",
  gotchas: [
    "§c§pivot()§/c§ without explicit values triggers a full scan to find distinct values — always pass them explicitly: §c§.pivot('month', ['Jan','Feb','Mar'])§/c§",
    "After §c§groupBy().agg()§/c§, grouped columns appear first — the output schema may differ from input"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.groupBy.html",
  example: String.raw`from pyspark.sql import functions as F

# Multi-column groupBy with named aggregates
summary_df = (df
    .groupBy("region", "product_category")
    .agg(
        F.count("order_id").alias("order_count"),
        F.sum("revenue").alias("total_revenue"),
        F.avg("discount_pct").alias("avg_discount"),
        F.max("order_date").alias("last_order_date"),
    )
    .orderBy(F.desc("total_revenue"))
)

# Pivot: one row per customer, one column per month
monthly = (df
    .groupBy("customer_id")
    .pivot("month", ["Jan", "Feb", "Mar", "Apr"])
    .sum("revenue")
)`
},
"groupby & windows::window functions": {
  summary: "Window functions compute a value for each row based on a group of related rows (the 'window') without collapsing rows like §c§groupBy()§/c§. The §c§Window§/c§ spec defines the partition (like GROUP BY), ordering, and optional frame bounds. Common functions: §c§rank()§/c§, §c§dense_rank()§/c§, §c§row_number()§/c§, §c§lag()§/c§, §c§lead()§/c§, running totals.",
  when_to_use: "Use window functions to add rankings, running totals, or lagged values to each row while keeping all rows. The classic use case is 'top N per group' using §c§row_number()§/c§ filtered to §c§rn == 1§/c§.",
  gotchas: [
    "Window functions with large partitions (high-cardinality keys) can cause OOM — all rows in a partition must fit on one executor",
    "§c§rank()§/c§ leaves gaps after ties (1,1,3); §c§dense_rank()§/c§ does not (1,1,2); §c§row_number()§/c§ is always unique",
    "Omitting §c§partitionBy()§/c§ makes the whole DataFrame one partition — never do this on large data"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/window.html",
  example: String.raw`from pyspark.sql import Window, functions as F

# Partition by department, order by salary descending
w = Window.partitionBy("department").orderBy(F.desc("salary"))

ranked = (employees_df
    .withColumn("rank",         F.rank().over(w))
    .withColumn("dense_rank",   F.dense_rank().over(w))
    .withColumn("row_num",      F.row_number().over(w))
    .withColumn("prev_salary",  F.lag("salary", 1).over(w))
    .withColumn("salary_delta", F.col("salary") - F.lag("salary", 1).over(w))
)

# Top earner per department
top_per_dept = ranked.filter(F.col("row_num") == 1)

# Running 7-day revenue total (frame-based window)
w_rolling = (Window
    .partitionBy("store_id")
    .orderBy("date")
    .rowsBetween(-6, 0))
df.withColumn("revenue_7d", F.sum("revenue").over(w_rolling))`
},

// ── joins, sort & dedup ─────────────────────────────────────────
"joins, sort & dedup::joins": {
  summary: "PySpark supports all standard SQL join types. §c§left_semi§/c§ returns only left rows that have a match (like §c§WHERE EXISTS§/c§). §c§left_anti§/c§ returns only left rows with no match (like §c§WHERE NOT EXISTS§/c§). Broadcast joins avoid shuffling the large table by replicating the small table to every executor — critical for performance when joining a large table to a small lookup.",
  when_to_use: "Spark broadcasts tables under 10 MB automatically (§c§spark.sql.autoBroadcastJoinThreshold§/c§). Use §c§F.broadcast()§/c§ to force it for a larger table that still fits in executor memory. Use §c§left_semi§/c§ instead of inner join when you only need columns from the left table.",
  gotchas: [
    "After joining on column names (not expressions), the join key appears only once. After joining on expressions (§c§df1.id == df2.user_id§/c§), both columns appear — drop duplicates explicitly",
    "Joining two DataFrames that come from the same source makes references like §c§df1.id == df2.id§/c§ ambiguous — give each side an §c§alias()§/c§ and use §c§F.col(\"a.id\")§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.join.html",
  example: String.raw`from pyspark.sql import functions as F

# Inner join on shared column name (key column appears once)
orders_with_customers = (orders_df
    .join(customers_df, on="customer_id", how="inner"))

# Left join on expression (both columns kept — rename/drop needed)
enriched = (events_df
    .join(users_df,
          events_df.user_id == users_df.id,
          how="left")
    .drop(users_df.id))

# Broadcast join for small lookup table
from pyspark.sql.functions import broadcast
result = (large_df
    .join(broadcast(country_codes_df), on="country_code", how="left"))

# Anti-join: find orders with no matching customer
orphaned = orders_df.join(customers_df, on="customer_id", how="left_anti")`
},
"joins, sort & dedup::sort, dedup & nulls": {
  summary: "§c§dropDuplicates()§/c§ removes duplicate rows based on all or a subset of columns. §c§dropna()§/c§ removes rows with null values, optionally in specific columns. §c§fillna()§/c§ replaces nulls with a constant or column-level defaults. §c§orderBy()§/c§/§c§sort()§/c§ are aliases — both trigger a full sort (expensive operation).",
  when_to_use: "Use §c§dropDuplicates(['id'])§/c§ to deduplicate by key rather than all columns. Use §c§fillna({'col': default})§/c§ to apply different defaults per column. Avoid sorting unless required for output — prefer §c§orderBy()§/c§ only at the final stage of a pipeline.",
  gotchas: [
    "§c§orderBy()§/c§/§c§sort()§/c§ shuffles the whole dataset across the cluster — do it once, as the last step, and only when the output order matters",
    "§c§dropDuplicates()§/c§ keeps an arbitrary row among duplicates — if you need the latest row, use §c§row_number()§/c§ window function instead"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.dropDuplicates.html",
  example: String.raw`from pyspark.sql import functions as F

# Dedup by key (keep arbitrary row per key)
deduped = df.dropDuplicates(["user_id", "event_date"])

# Keep most recent row per user (deterministic)
from pyspark.sql import Window
w = Window.partitionBy("user_id").orderBy(F.desc("event_ts"))
latest = (df
    .withColumn("rn", F.row_number().over(w))
    .filter(F.col("rn") == 1)
    .drop("rn"))

# Null handling
clean = (df
    .dropna(subset=["user_id", "event_type"])   # drop rows missing key fields
    .fillna({"country": "UNKNOWN",
             "amount":  0.0,
             "score":   -1})                     # fill by column
)

# Sort only at output
final = df.orderBy(F.desc("revenue"), F.asc("region"))`
},
"joins, sort & dedup::union & set operations": {
  summary: "§c§union()§/c§ stacks two DataFrames by column position (both must have same number of columns). §c§unionByName()§/c§ matches by column name (safer, allows different column order). §c§intersect()§/c§ returns rows present in both. §c§subtract()§/c§ returns rows in the first DataFrame not in the second. §c§intersect()§/c§ and §c§subtract()§/c§ return distinct rows; §c§union()§/c§ and §c§unionByName()§/c§ keep duplicates, so add §c§.distinct()§/c§ if you need SQL §c§UNION§/c§ behaviour.",
  when_to_use: "Always prefer §c§unionByName()§/c§ over §c§union()§/c§ — positional matching silently produces wrong results if schemas differ. Use §c§unionByName(allowMissingColumns=True)§/c§ (Spark 3.1+) when schemas partially overlap.",
  gotchas: [
    "§c§union()§/c§ matches by position, not name — if column order differs between DataFrames, data will be silently mixed up",
    "Set operations like §c§intersect()§/c§ and §c§subtract()§/c§ perform a shuffle to find duplicates — they are expensive on large DataFrames"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.unionByName.html",
  example: String.raw`# Safe union by name (Spark 3.1+ allows missing columns)
combined = df_jan.unionByName(df_feb, allowMissingColumns=True)

# Combine multiple monthly files
from functools import reduce
monthly_dfs = [spark.read.parquet(f"s3://bucket/month={m}/") for m in months]
all_data = reduce(lambda a, b: a.unionByName(b), monthly_dfs)

# Rows in current but not in previous snapshot (new/changed rows)
new_rows = current_df.subtract(previous_df)

# Rows present in both (for reconciliation)
common = current_df.intersect(previous_df)

# Limit output for sampling
df.limit(1000).toPandas()`
},

// ── sql ─────────────────────────────────────────────────────────
"sql::views & queries": {
  summary: "§c§createOrReplaceTempView()§/c§ registers a DataFrame as a temporary SQL table scoped to the current SparkSession. §c§createOrReplaceGlobalTempView()§/c§ registers it in the global §c§global_temp§/c§ database, visible across sessions on the same cluster. §c§spark.sql()§/c§ executes any SQL string and returns a DataFrame. Parameterized queries via §c§args=§/c§ are supported with named §c§:param§/c§ markers (Spark 3.4+) and positional §c§?§/c§ markers (Spark 3.5+) — prefer this over f-strings to avoid SQL injection.",
  when_to_use: "Use temp views when you have complex multi-step SQL that's cleaner to write in SQL than DataFrame API, or when handing data off to SQL-oriented team members. Use §c§spark.sql()§/c§ for DDL operations (§c§CREATE TABLE§/c§, §c§ALTER TABLE§/c§, §c§GRANT§/c§).",
  gotchas: [
    "Temp views are session-scoped — they disappear when the SparkSession ends or the notebook is detached",
    "Global temp views are accessed as §c§global_temp.view_name§/c§ in SQL — the schema prefix is required",
    "Avoid building SQL with Python f-strings on untrusted input — use the §c§args=§/c§ parameter instead to prevent injection"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.SparkSession.sql.html",
  see: ["c-sparksql"],
  example: String.raw`# Register and query
df.createOrReplaceTempView("orders")
customers_df.createOrReplaceTempView("customers")

result = spark.sql("""
    SELECT
        c.region,
        DATE_TRUNC('month', o.order_date) AS month,
        COUNT(DISTINCT o.customer_id)     AS unique_buyers,
        SUM(o.revenue)                    AS total_revenue,
        AVG(o.order_value)                AS avg_order
    FROM orders o
    JOIN customers c USING (customer_id)
    WHERE o.order_date >= '2024-01-01'
    GROUP BY 1, 2
    ORDER BY 1, 2
""")

# Parameterized query (Spark 3.4+) — safe, no injection risk
df = spark.sql(
    "SELECT * FROM orders WHERE order_date >= :start",
    args={"start": "2024-01-01"})`
},
"sql::modern sql": {
  summary: "Newer Spark SQL is shorter to write. Pipe syntax (§c§|>§/c§, Spark 4.0) starts from the table and adds one step per line. §c§GROUP BY ALL§/c§ groups by every column that isn't aggregated. §c§QUALIFY§/c§ (Spark 4.2) filters on a window function without a subquery. Recursive queries (§c§WITH RECURSIVE§/c§, Spark 4.1) walk trees and build series.",
  when_to_use: "Use pipe syntax for long queries you would otherwise nest or split into many CTEs. Use §c§QUALIFY§/c§ for \"latest row per key\" and \"top N per group\". Use a recursive query for hierarchies such as managers or folders.",
  gotchas: [
    "On Databricks, §c§QUALIFY§/c§ and §c§GROUP BY ALL§/c§ work in every supported runtime. Pipe syntax needs Databricks Runtime 16.2+",
    "In pipe syntax the order of the lines is the order of the steps, so a §c§WHERE§/c§ after §c§AGGREGATE§/c§ works like §c§HAVING§/c§",
    "A recursive query stops with an error after 100 levels by default. Raise the limit with §c§WITH RECURSIVE t(n) MAX RECURSION LEVEL 500 AS (...)§/c§",
    "§c§GROUP BY ALL§/c§ changes its grouping when you add a column to §c§SELECT§/c§ — check the row count after editing"
  ],
  doc: "https://spark.apache.org/docs/latest/sql-pipe-syntax.html",
  example: String.raw`spark.createDataFrame([
    ("ann", "eng", 90, None), ("bob", "hr", 70, "ann"),
    ("cat", "eng", 95, "ann"), ("dan", "hr", 65, "bob"),
], "name string, dept string, pay int, boss string").createOrReplaceTempView("emp")

# Pipe syntax: one step per line (Spark 4.0+)
spark.sql("""
    FROM emp
    |> WHERE pay > 60
    |> AGGREGATE avg(pay) AS avg_pay GROUP BY dept
    |> ORDER BY avg_pay DESC
""").show()
# +----+-------+
# |dept|avg_pay|
# +----+-------+
# | eng|   92.5|
# |  hr|   67.5|
# +----+-------+

# GROUP BY ALL + LISTAGG: names joined into one string
spark.sql("""
    SELECT dept, count(*) AS n,
           listagg(name, ', ') WITHIN GROUP (ORDER BY name) AS names
    FROM emp GROUP BY ALL ORDER BY dept
""").show()
# +----+---+--------+
# |dept|  n|   names|
# +----+---+--------+
# | eng|  2|ann, cat|
# |  hr|  2|bob, dan|
# +----+---+--------+

# QUALIFY: top earner per department (Spark 4.2+, Databricks)
spark.sql("""
    SELECT name, dept, pay FROM emp
    QUALIFY row_number() OVER (PARTITION BY dept ORDER BY pay DESC) = 1
    ORDER BY dept
""").show()
# +----+----+---+
# |name|dept|pay|
# +----+----+---+
# | cat| eng| 95|
# | bob|  hr| 70|
# +----+----+---+

# Recursive query: everyone below ann, with their level (Spark 4.1+)
spark.sql("""
    WITH RECURSIVE team(name, lvl) AS (
        SELECT name, 0 FROM emp WHERE boss IS NULL
        UNION ALL
        SELECT e.name, t.lvl + 1 FROM emp e JOIN team t ON e.boss = t.name
    )
    SELECT * FROM team ORDER BY lvl, name
""").show()
# +----+---+
# |name|lvl|
# +----+---+
# | ann|  0|
# | bob|  1|
# | cat|  1|
# | dan|  2|
# +----+---+`
},
"sql::sql scripts & variables": {
  summary: "Spark SQL can hold logic of its own. Session variables keep a value for later queries. SQL functions wrap an expression under a name, and Spark optimises them like normal SQL. SQL scripts (§c§BEGIN … END§/c§) add local variables, §c§IF§/c§, §c§WHILE§/c§ and §c§FOR§/c§ loops and error handlers.",
  when_to_use: "Use session variables for a date or limit shared by several queries. Use a SQL function instead of a Python UDF when plain SQL can do the job. Use scripts to move stored procedures or multi-step SQL jobs to Spark without wrapping them in Python.",
  gotchas: [
    "Scripts are on by default from Spark 4.1 (Databricks Runtime 16.3+). In Spark 4.0 you had to set §c§spark.sql.scripting.enabled=true§/c§",
    "If a variable and a column share a name, the column wins — use a prefix such as §c§v_§/c§",
    "§c§spark.sql()§/c§ returns only the result of the last §c§SELECT§/c§ in a script",
    "Variables last as long as the session and can't replace a table name directly. Use §c§IDENTIFIER(var)§/c§ for that"
  ],
  doc: "https://spark.apache.org/docs/latest/sql-ref-scripting.html",
  example: String.raw`spark.createDataFrame(
    [("ann", "eng", 90), ("bob", "hr", 70), ("cat", "eng", 95)],
    "name string, dept string, pay int").createOrReplaceTempView("emp")

# Session variable: set once, use in later queries
spark.sql("DECLARE OR REPLACE VARIABLE min_pay INT DEFAULT 80")
print(spark.sql("SELECT * FROM emp WHERE pay >= min_pay").count())   # 2
spark.sql("SET VAR min_pay = 60")
print(spark.sql("SELECT * FROM emp WHERE pay >= min_pay").count())   # 3

# SQL function: as fast as writing the expression by hand
spark.sql("""
    CREATE OR REPLACE TEMPORARY FUNCTION yearly(p INT)
    RETURNS INT RETURN p * 12
""")
spark.sql("SELECT name, yearly(pay) AS year_pay FROM emp ORDER BY name LIMIT 1").show()
# +----+--------+
# |name|year_pay|
# +----+--------+
# | ann|    1080|
# +----+--------+

# Script: loop over rows, collect a total (Spark 4.1+)
spark.sql("""
BEGIN
  DECLARE total INT DEFAULT 0;
  FOR r AS SELECT pay FROM emp WHERE dept = 'eng' DO
    SET total = total + r.pay;
  END FOR;
  IF total > 100 THEN
    SELECT 'over budget' AS status, total;
  ELSE
    SELECT 'ok' AS status, total;
  END IF;
END
""").show()
# +-----------+-----+
# |     status|total|
# +-----------+-----+
# |over budget|  185|
# +-----------+-----+

# Table name from a variable
spark.sql("DECLARE OR REPLACE VARIABLE tbl STRING DEFAULT 'emp'")
print(spark.sql("SELECT * FROM IDENTIFIER(tbl)").count())            # 3`
},
"sql::catalog": {
  summary: "The §c§Catalog§/c§ API (§c§spark.catalog§/c§) provides programmatic access to database metadata — listing tables, columns, databases, and managing table caches. It wraps the Hive Metastore or Unity Catalog depending on your Spark environment. Useful for building dynamic pipelines that discover tables at runtime.",
  when_to_use: "Use §c§tableExists()§/c§ in idempotent pipelines before creating or dropping tables. Use §c§listTables()§/c§ / §c§listColumns()§/c§ in metadata-driven frameworks that process tables dynamically.",
  gotchas: [
    "In Databricks with Unity Catalog, use the three-part name §c§catalog.schema.table§/c§ — §c§listTables()§/c§ operates on the current database unless you specify one",
    "§c§spark.catalog.clearCache()§/c§ clears all cached tables — use §c§spark.catalog.uncacheTable('name')§/c§ to target a specific table"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/catalog.html",
  see: ["c-unity"],
  example: String.raw`# Check existence before creating
if not spark.catalog.tableExists("my_db.processed_events"):
    df.write.saveAsTable("my_db.processed_events")

# List all tables in a database
tables = spark.catalog.listTables("my_db")
for t in tables:
    print(f"{t.name} ({t.tableType})")

# Introspect schema of an existing table
cols = spark.catalog.listColumns("my_db.processed_events")
for c in cols:
    print(f"  {c.name}: {c.dataType} nullable={c.nullable}")`
},

// ── writing data ────────────────────────────────────────────────
"writing data::save modes & formats": {
  summary: "The §c§DataFrameWriter§/c§ API supports four save modes: §c§overwrite§/c§ (replace existing data), §c§append§/c§ (add rows), §c§ignore§/c§ (no-op if exists), §c§error§/c§/§c§errorIfExists§/c§ (default — raise error if exists). Parquet is the recommended format. §c§partitionBy()§/c§ writes data into directory partitions (Hive-style), enabling partition pruning on reads.",
  when_to_use: "Partition large tables by low-cardinality columns you filter on often, such as date or region. Partitioning by something like §c§user_id§/c§ creates millions of tiny files. Use §c§overwrite§/c§ mode with §c§partitionOverwriteMode=dynamic§/c§ to replace only affected partitions.",
  gotchas: [
    "§c§mode('overwrite')§/c§ on a partitioned table with dynamic partition overwrite enabled replaces only the partitions present in the DataFrame — set §c§spark.conf.set('spark.sql.sources.partitionOverwriteMode', 'dynamic')§/c§",
    "Writing too many small files is a common performance killer — always §c§repartition()§/c§ or §c§coalesce()§/c§ to a reasonable number before writing"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrameWriter.html",
  see: ["c-delta"],
  example: String.raw`# Write partitioned Parquet (recommended for large tables)
(df
    .repartition("year", "month")          # co-locate by partition key
    .write
    .mode("overwrite")
    .partitionBy("year", "month")
    .parquet("s3://bucket/processed/events/"))

# Append to existing partitioned table
(new_events_df
    .write
    .mode("append")
    .partitionBy("date")
    .parquet("s3://bucket/processed/events/"))

# Write single file for downstream tools
(df.coalesce(1)
   .write
   .mode("overwrite")
   .option("header", "true")
   .csv("s3://bucket/reports/daily_summary/"))`
},
"writing data::tables & jdbc": {
  summary: "§c§saveAsTable()§/c§ writes data and registers it in the Spark/Hive Metastore as a managed table. §c§insertInto()§/c§ appends to an existing table by column position. JDBC write uses a JDBC driver to write to relational databases. The table format defaults to Parquet unless Delta is configured.",
  when_to_use: "Use §c§saveAsTable()§/c§ when you want the table to be queryable by name after the job. Use JDBC for pushing aggregated results back to a relational data warehouse (Postgres, MySQL, SQL Server) — not for large-scale writes due to JDBC throughput limits.",
  gotchas: [
    "§c§insertInto()§/c§ inserts by column position, not name — column order in the DataFrame must exactly match the table schema",
    "JDBC writes open one connection per DataFrame partition — set §c§numPartitions§/c§ to cap that so you don't overload the database. JDBC reads use a single connection unless you set §c§partitionColumn§/c§ and its bounds"
  ],
  doc: "https://spark.apache.org/docs/latest/sql-data-sources-jdbc.html",
  see: ["c-secrets"],
  example: String.raw`# Save as Delta table in Unity Catalog
(df.write
   .mode("overwrite")
   .format("delta")
   .option("overwriteSchema", "true")
   .saveAsTable("catalog.schema.processed_events"))

# JDBC write to PostgreSQL
(summary_df
    .write
    .format("jdbc")
    .options(
        url="jdbc:postgresql://host:5432/analytics",
        dbtable="public.daily_summary",
        user="etl_user",
        password=dbutils.secrets.get("scope", "pg-password"),
        driver="org.postgresql.Driver",
        numPartitions="8",
        batchsize="10000",
    )
    .mode("overwrite")
    .save())`
},

// ── structured streaming ────────────────────────────────────────
"structured streaming::read & write a stream": {
  summary: "Structured Streaming treats new data as rows added to a table and runs your normal DataFrame code on each new batch. The checkpoint folder remembers what has been processed, so a restarted job carries on where it stopped. §c§trigger(availableNow=True)§/c§ processes everything new, then stops — streaming code run like a batch job.",
  when_to_use: "Use §c§availableNow§/c§ for jobs that run on a schedule and should only process new data. Use §c§processingTime§/c§ when results must stay fresh all day. On Databricks, read files with Auto Loader (§c§cloudFiles§/c§) instead of the plain file source.",
  gotchas: [
    "Every query needs its own §c§checkpointLocation§/c§. Sharing or deleting one causes missing or repeated data",
    "File streams need a schema: Spark doesn't infer it unless you turn that on",
    "§c§outputMode(\"append\")§/c§ is the default. Aggregations without a watermark need §c§\"complete\"§/c§ or §c§\"update\"§/c§",
    "Databricks serverless notebooks and jobs only allow §c§availableNow§/c§ (and the deprecated §c§once§/c§) triggers",
    "§c§foreachBatch§/c§ can run a batch twice after a failure — make the write repeatable, for example with §c§MERGE§/c§"
  ],
  doc: "https://spark.apache.org/docs/latest/streaming/index.html",
  see: ["c-autoloader", "c-lakeflow", "c-cdf"],
  example: String.raw`from pyspark.sql import functions as F

# Test data: a folder where new JSON files arrive
(spark.createDataFrame([(1, "eng", 90), (2, "hr", 70), (3, "eng", 95)],
                       "id int, dept string, pay int")
      .write.mode("overwrite").json("landing/"))

stream = (spark.readStream
    .schema("id INT, dept STRING, pay INT")
    .json("landing/"))

# Process what's new, write to a Delta table, then stop
query = (stream
    .withColumn("loaded_at", F.current_timestamp())
    .writeStream
    .format("delta")
    .option("checkpointLocation", "chk/emp_bronze")
    .trigger(availableNow=True)
    .toTable("emp_bronze"))
query.awaitTermination()
print(spark.table("emp_bronze").count())     # 3

# Run it again: nothing new, so nothing is added twice
# Any batch code on each micro-batch, for example an upsert
from delta.tables import DeltaTable

def upsert(batch, batch_id):
    (DeltaTable.forName(spark, "emp_bronze").alias("t")
        .merge(batch.dropDuplicates(["id"]).alias("s"), "t.id = s.id")
        .whenMatchedUpdate(set={"pay": "s.pay"})
        .whenNotMatchedInsert(values={
            "id": "s.id", "dept": "s.dept", "pay": "s.pay",
            "loaded_at": "current_timestamp()"})
        .execute())

(stream.writeStream
    .foreachBatch(upsert)
    .option("checkpointLocation", "chk/emp_upsert")
    .trigger(availableNow=True)
    .start()
    .awaitTermination())
print(spark.table("emp_bronze").count())     # still 3

for q in spark.streams.active:               # running queries
    print(q.name, q.status["message"])`
},
"structured streaming::windows & late data": {
  summary: "§c§F.window()§/c§ groups events into time slots by the time in the data, not the time they arrive. The watermark says how long to wait for late events: with 10 minutes, a slot is final once Spark has seen an event more than 10 minutes past its end. After that Spark writes the result and frees the memory.",
  when_to_use: "Use this for counts per minute, sessions and rolling averages on live data, and for removing repeated events. Real-time mode is for pipelines that need results in well under a second; normal micro-batches are fine for everything else.",
  gotchas: [
    "Without a watermark Spark keeps every window in memory forever",
    "Events that arrive after the watermark are dropped without an error",
    "In §c§append§/c§ mode a window only appears once it is final, so the newest results always lag by the watermark delay",
    "You can't change the grouping or window size and keep the old checkpoint — start a new one"
  ],
  doc: "https://spark.apache.org/docs/latest/streaming/apis-on-dataframes-and-datasets.html#handling-late-data-and-watermarking",
  example: String.raw`from pyspark.sql import functions as F

(spark.createDataFrame([
    ("a1", "home", "2026-01-01 10:01:00"),
    ("a2", "home", "2026-01-01 10:03:00"),
    ("a2", "home", "2026-01-01 10:03:00"),     # sent twice
    ("a3", "cart", "2026-01-01 10:06:00"),
], "event_id string, page string, ts string")
    .write.mode("overwrite").json("events/"))

events = (spark.readStream
    .schema("event_id STRING, page STRING, ts TIMESTAMP")
    .json("events/"))

# Remove repeats, then count per page and 5-minute window
counts = (events
    .withWatermark("ts", "10 minutes")
    .dropDuplicatesWithinWatermark(["event_id"])
    .groupBy(F.window("ts", "5 minutes"), "page")
    .count())

# "complete" shows every window; use "append" for a real target table
query = (counts.writeStream
    .outputMode("complete")
    .format("memory").queryName("clicks")      # in-memory table, for tests
    .trigger(availableNow=True)
    .start())
query.awaitTermination()

(spark.table("clicks")
    .select(F.date_format("window.start", "HH:mm").alias("start"), "page", "count")
    .orderBy("start").show())
# +-----+----+-----+
# |start|page|count|
# +-----+----+-----+
# |10:00|home|    2|
# |10:05|cart|    1|
# +-----+----+-----+

print(query.lastProgress["numInputRows"])      # rows in the last batch`
},

// ── performance ─────────────────────────────────────────────────
"performance::caching & partitions": {
  summary: "§c§cache()§/c§ keeps a DataFrame in memory and spills to disk when it doesn't fit. §c§persist()§/c§ does the same by default (§c§MEMORY_AND_DISK_DESER§/c§) but lets you pick another level, such as §c§MEMORY_ONLY§/c§ or §c§DISK_ONLY§/c§. §c§repartition(n)§/c§ performs a full shuffle; §c§coalesce(n)§/c§ merges partitions without a shuffle (only reduces partition count).",
  when_to_use: "Cache a DataFrame when it's used in multiple downstream actions (e.g. both a count and a write). Repartition before a wide join or shuffle-heavy operation to control parallelism. Use §c§coalesce()§/c§ before writing to reduce small output files. On Databricks Delta tables, prefer liquid clustering (§c§CLUSTER BY§/c§) over manual repartitioning for data-skipping (see the Delta Lake section).",
  gotchas: [
    "Caching is lazy — the DataFrame is not actually cached until the first action. Call §c§df.cache().count()§/c§ to force materialisation",
    "§c§coalesce()§/c§ can only reduce partitions, not increase them — and the resulting partitions may be unequal in size, causing skew",
    "On Databricks serverless compute, §c§cache()§/c§ and §c§persist()§/c§ need environment version 5 or newer and a preview feature switched on; §c§CACHE TABLE§/c§ doesn't work there at all"
  ],
  doc: "https://spark.apache.org/docs/latest/sql-performance-tuning.html",
  see: ["c-optimize"],
  example: String.raw`from pyspark import StorageLevel

# Cache for multiple reuse (force materialisation immediately)
filtered_df = df.filter(F.col("status") == "active").cache()
filtered_df.count()   # triggers caching

# Use multiple times without re-computing
count_by_region = filtered_df.groupBy("region").count()
top_customers    = filtered_df.orderBy(F.desc("ltv")).limit(100)

filtered_df.unpersist()   # release memory when done

# Persist to disk for very large DataFrames
large_df.persist(StorageLevel.MEMORY_AND_DISK_DESER)

# Repartition before a heavy join
left_df  = orders_df.repartition(200, "customer_id")
right_df = events_df.repartition(200, "customer_id")
joined   = left_df.join(right_df, on="customer_id")

# Coalesce before writing to control file count
df.coalesce(8).write.parquet("s3://bucket/output/")`
},
"performance::explain & debug": {
  summary: "§c§explain()§/c§ prints the query execution plan — from the unresolved logical plan through to the final physical plan. The physical plan shows what Spark actually executes: scan types, join strategies (BroadcastHashJoin, SortMergeJoin), exchange (shuffle) operations, and filter pushdowns. The Spark UI at port 4040 provides the full visual DAG, stage details, and task metrics.",
  when_to_use: "Run §c§explain('formatted')§/c§ when a job is slower than expected — look for missing filter pushdowns, unexpected SortMergeJoins (vs BroadcastHashJoins), and unnecessary shuffles (§c§Exchange§/c§ nodes). In Databricks, use the built-in query plan visualiser. Spark 4.0 also standardises error messages with error classes (e.g. §c§[DIVIDE_BY_ZERO]§/c§) that name the cause and suggest fixes.",
  gotchas: [
    "A plan with many consecutive §c§Project§/c§ nodes from chained §c§withColumn()§/c§ calls can slow plan analysis — batch into a single §c§select()§/c§",
    "§c§Exchange§/c§ in the physical plan means a shuffle — each shuffle writes to disk and sends data over the network, making it the most expensive operation"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.explain.html",
  see: ["c-clustering"],
  example: String.raw`# Show full formatted plan (easiest to read)
df.groupBy("region").agg(F.sum("revenue")).explain("formatted")

# Key things to look for in the plan:
# ✓ FileScan with PartitionFilters: [...] = partition pruning working
# ✓ BroadcastHashJoin = no shuffle for joins
# ✗ SortMergeJoin = full shuffle both sides
# ✗ Exchange (shuffle) = data redistribution across nodes

# Check partition count and size
print(f"Partitions: {df.rdd.getNumPartitions()}")

# Set log level for noise reduction
spark.sparkContext.setLogLevel("WARN")

# In Databricks: Spark UI available via cluster UI → Spark UI tab`
},

// ── semi-structured & plots ─────────────────────────────────────
"semi-structured & plots::variant": {
  summary: "§c§VARIANT§/c§ (Spark 4.0+, GA in 4.1) is a native binary type for semi-structured data — JSON-like nested objects and arrays stored in one column without a fixed schema, while remaining efficiently queryable. Parse JSON with §c§parse_json()§/c§, extract fields with §c§variant_get(v, '$.path', 'type')§/c§ (in SQL, Databricks and Spark 4.1+ also accept the shorter §c§v:path::type§/c§), and check types with §c§schema_of_variant()§/c§. Spark 4.1 adds shredding, which stores common fields as real columns for faster reads. Spark 4.3 adds §c§variant_set()§/c§, §c§variant_insert()§/c§ and §c§variant_delete()§/c§.",
  when_to_use: "Use §c§VARIANT§/c§ for ingesting evolving or heterogeneous JSON (IoT payloads, event/web logs, API responses) where a rigid §c§StructType§/c§ would break on schema drift. It avoids repeated parse costs at query time, unlike storing raw JSON strings. Prefer an explicit §c§StructType§/c§ when the schema is stable and known.",
  gotchas: [
    "§c§VARIANT§/c§ requires Spark 4.0+, or Databricks Runtime 15.4 LTS+; it does not exist in Spark 3.x",
    "Path extraction returns §c§NULL§/c§ for missing keys rather than erroring — validate presence when NULLs are meaningful in your data",
    "§c§variant_get()§/c§ raises an error when the value can't be cast to the requested type, whatever the ANSI setting. Use §c§try_variant_get()§/c§ to get §c§NULL§/c§ instead"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.functions.parse_json.html",
  example: String.raw`from pyspark.sql import functions as F

# Parse a JSON string column into VARIANT
df = df.withColumn("v", F.parse_json(F.col("json_str")))

# Extract nested fields (typed)
events = df.select(
    F.variant_get("v", "$.user.id",   "int").alias("user_id"),
    F.variant_get("v", "$.event",     "string").alias("event"),
    F.variant_get("v", "$.tags[0]",   "string").alias("first_tag"),
)

# Colon path syntax (Databricks, or Spark 4.1+)
df.createOrReplaceTempView("events")
spark.sql("""
    SELECT v:user.id::int    AS user_id,
           v:event::string   AS event,
           v:metrics.score::double AS score
    FROM events
    WHERE v:event::string = 'purchase'
""")

# Inspect the inferred structure
df.select(F.schema_of_variant("v")).show(truncate=False)

# One row per key (or per array element)
spark.sql("""
    SELECT key, value::string AS value
    FROM events, LATERAL variant_explode(v)
""").show()`
},
"semi-structured & plots::.plot api": {
  summary: "Spark 4.0 adds native Plotly-based plotting directly on PySpark DataFrames via §c§df.plot§/c§ — no manual §c§.toPandas()§/c§ conversion. Spark automatically samples or aggregates the data before rendering. Supports §c§.plot.line()§/c§, §c§.plot.bar()§/c§, §c§.plot.scatter()§/c§, §c§.plot.hist()§/c§, §c§.plot.box()§/c§, §c§.plot.pie()§/c§, and §c§.plot.area()§/c§.",
  when_to_use: "Use for quick exploratory visualisation inside notebooks (Databricks, Jupyter) when you want a chart straight from a Spark DataFrame. For very large results, pre-aggregate with §c§groupBy().agg()§/c§ first so the plotted sample is meaningful. For production dashboards, still export to a BI tool.",
  gotchas: [
    "Requires Spark 4.0+ and §c§plotly§/c§ installed on the driver (§c§pip install plotly§/c§)",
    "Spark samples/limits rows before plotting — a raw §c§.plot.scatter()§/c§ on billions of rows shows a sample, not every point; aggregate first for accuracy",
    "In Databricks, the built-in §c§display(df)§/c§ charting is still available and does not require plotly"
  ],
  doc: "https://spark.apache.org/docs/latest/api/python/reference/pyspark.sql/api/pyspark.sql.DataFrame.plot.html",
  see: ["c-display"],
  example: String.raw`# Spark 4.0+ native plotting (Plotly backend)
# pip install plotly

# Line chart straight from a Spark DataFrame
monthly = (df.groupBy("month")
             .agg(F.sum("revenue").alias("revenue"))
             .orderBy("month"))
fig = monthly.plot.line(x="month", y="revenue")
fig.show()

# Bar chart of top categories
(df.groupBy("category")
   .count()
   .orderBy(F.desc("count"))
   .limit(10)
   .plot.bar(x="category", y="count"))

# Histogram of a numeric column (Spark bins server-side)
df.plot.hist(column="amount", bins=50)

# Scatter (sampled automatically for large data)
df.plot.scatter(x="days_active", y="ltv")`
},

});
