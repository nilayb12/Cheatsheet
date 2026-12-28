// PySpark & Databricks Cheatsheet — card details for the Databricks page
// "example" uses String.raw, so backslashes (\n, \d) stay exactly as typed. Text with a
// backtick or ${ needs a normal template literal instead. §c§ … §/c§ marks inline code.

window.CARD_DATA = Object.assign(window.CARD_DATA || {}, {

// ── notebook magic ──────────────────────────────────────────────
"notebook magic::cell magics": {
  summary: "Databricks notebook magic commands are commands that start with §c§%§/c§ on the first line of a cell and change how the whole cell runs. §c§%sql§/c§ runs the cell as Spark SQL. §c§%sh§/c§ runs shell commands on the driver node. §c§%md§/c§ renders Markdown. §c§%run§/c§ executes another notebook inline, sharing its variables and functions with the current notebook.",
  when_to_use: "Use §c§%sql§/c§ for DDL (§c§OPTIMIZE§/c§, §c§VACUUM§/c§, §c§CREATE TABLE§/c§) and ad-hoc SQL queries. Use §c§%sh§/c§ to install system packages, check disk usage, or debug driver-side file issues. Use §c§%run§/c§ to import shared utility notebooks (config, helper functions).",
  gotchas: [
    "§c§%sh§/c§ only runs on the driver — it does not execute on worker nodes. Use §c§sc.parallelize§/c§ with subprocess calls if you need to run shell commands on workers",
    "§c§%run§/c§ executes the target notebook in the current scope — all variables defined in the child notebook become available in the parent, which can cause naming collisions"
  ],
  doc: "https://docs.databricks.com/aws/en/notebooks/notebooks-code",
  example: String.raw`# In a cell: run SQL directly
# %sql
# SELECT region, SUM(revenue) AS total
# FROM catalog.schema.orders
# GROUP BY 1
# ORDER BY 2 DESC

# In a cell: install a package then restart Python
# %pip install great-expectations

# In a cell: run a shared utilities notebook
# %run ./utils/common_functions

# After %run, functions from common_functions are available:
# result = transform_events(df, config)

# In a cell: shell commands on driver
# %sh
# du -sh /Volumes/prod/raw/uploads/
# free -h`
},
"notebook magic::install packages": {
  summary: "§c§%pip install§/c§ installs Python packages into the notebook's Python environment on all cluster nodes via pip. It does not restart Python for you: if you update a package that is already loaded, run §c§dbutils.library.restartPython()§/c§ to pick up the new version.",
  when_to_use: "Use §c§%pip install§/c§ for per-notebook dependencies. If every notebook on a cluster needs a library, install it on the cluster's Libraries tab instead: §c§%pip§/c§ installs are gone when the notebook detaches or the cluster restarts.",
  gotchas: [
    "§c§dbutils.library.restartPython()§/c§ clears every variable defined so far, so put installs and the restart at the top of the notebook",
    "Packages installed with §c§%pip§/c§ are not available in Scala or R cells — each language has its own environment",
    "Pin versions (§c§polars==2.2.0§/c§) in anything that runs as a job, or a new release can break it overnight"
  ],
  doc: "https://docs.databricks.com/aws/en/libraries/notebooks-python-libraries",
  example: String.raw`# Install specific version (in first notebook cell)
# %pip install great-expectations==1.18.2 polars==2.2.0

# Requirements file (checked into your repo)
# %pip install -r /Workspace/Shared/my-project/requirements.txt

# Restart Python so the new versions are used:
# dbutils.library.restartPython()

# Inline matplotlib config for crisp Retina display
# %config InlineBackend.figure_format = 'retina'
# %matplotlib inline

import matplotlib.pyplot as plt
plt.style.use('dark_background')`
},

// ── display & widgets ───────────────────────────────────────────
"display & widgets::display()": {
  summary: "§c§display(df)§/c§ renders a DataFrame as an interactive table in Databricks notebooks with sorting, filtering, pagination, and built-in chart builder. It supports DataFrames, Pandas DataFrames, Matplotlib figures, Plotly charts, and images. §c§displayHTML()§/c§ renders arbitrary HTML/CSS/JS inline in the notebook output.",
  when_to_use: "Always use §c§display()§/c§ instead of §c§df.show()§/c§ in Databricks notebooks — it provides far richer output and doesn't truncate columns. Use §c§display()§/c§ after any aggregation to get instant charting without writing extra code.",
  gotchas: [
    "§c§display()§/c§ collects data to the driver — for very large DataFrames, always §c§.limit()§/c§ first to avoid OOM on the driver",
    "§c§display()§/c§ is Databricks-specific and not available in standalone PySpark — code using it will fail outside Databricks"
  ],
  doc: "https://docs.databricks.com/aws/en/visualizations/",
  see: ["c-inspect", "c-plot"],
  example: String.raw`# Interactive table (use instead of .show() in Databricks)
display(df.limit(1000))

# Instant bar chart: pass a grouped DataFrame
display(
    df.groupBy("region", "product_category")
      .agg(F.sum("revenue").alias("total_revenue"))
)
# Click the chart icon in output to switch to bar/line/pie chart

# Render Matplotlib in notebook
import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(10, 5))
ax.plot(x_vals, y_vals)
display(fig)

# Embed HTML (e.g. custom status indicator)
displayHTML("""
  <div style='padding:12px;background:#1e1e26;color:#34d399;
              font-family:monospace;border-radius:8px'>
    ✓ Pipeline completed in 4m 32s
  </div>
""")`
},
"display & widgets::widgets": {
  summary: "Databricks widgets are interactive UI controls (text inputs, dropdowns, multiselects) that appear in the notebook toolbar. They parameterise notebooks for reuse — allowing the same notebook to run with different dates, environments, or filters without code changes. Widget values are always strings.",
  when_to_use: "Use widgets when a notebook is run repeatedly with different parameters (e.g. a daily report notebook with a configurable date range). Use §c§dbutils.notebook.run(path, timeout, arguments)§/c§ to pass widget values programmatically when orchestrating from a parent notebook or a Lakeflow job.",
  gotchas: [
    "Widget values are always strings — cast them explicitly: §c§int(dbutils.widgets.get('year'))§/c§",
    "You can't remove a widget and create it again in the same cell — run §c§dbutils.widgets.removeAll()§/c§ in a cell of its own",
    "The old §c§${name}§/c§ way of using a widget in SQL is replaced by §c§:name§/c§, which also protects against SQL injection"
  ],
  doc: "https://docs.databricks.com/aws/en/notebooks/widgets",
  example: String.raw`# Cell 1 (optional): clear old widgets — must be its own cell
# dbutils.widgets.removeAll()

# Cell 2: define widgets
dbutils.widgets.text("start_date", "2024-01-01", "Start Date")
dbutils.widgets.dropdown("environment", "prod",
    ["dev", "staging", "prod"], "Environment")
dbutils.widgets.multiselect("regions", "US",
    ["US", "EU", "APAC", "LATAM"], "Regions")

# Read values (always strings — cast as needed)
start_date  = dbutils.widgets.get("start_date")
environment = dbutils.widgets.get("environment")
regions     = dbutils.widgets.get("regions").split(",")

# Use in a query: pass values as parameters, never with an f-string
df = spark.sql("""
    SELECT * FROM IDENTIFIER(:env || '.sales.orders')
    WHERE order_date >= :start
      AND array_contains(split(:regions, ','), region)
""", args={"env": environment, "start": start_date,
           "regions": ",".join(regions)})

# In a SQL cell, widgets are parameters too (DBR 15.2+):
# %sql
# SELECT * FROM IDENTIFIER(:environment || '.sales.orders')
# WHERE order_date >= :start_date`
},

// ── dbutils ─────────────────────────────────────────────────────
"dbutils::files (dbutils.fs)": {
  summary: "§c§dbutils.fs§/c§ lists, copies, moves and deletes files in Unity Catalog volumes and cloud storage (S3, ADLS, GCS), with the same commands everywhere. Use §c§/Volumes/catalog/schema/volume/…§/c§ paths. The older §c§dbfs:/§/c§ paths and §c§/mnt§/c§ mounts still work in older workspaces.",
  when_to_use: "Use it to look into landing folders, move files between steps and clean up temporary output. In a volume you can also use normal Python (§c§open()§/c§, §c§pathlib§/c§, §c§shutil§/c§). To process the data inside the files, use §c§spark.read§/c§.",
  gotchas: [
    "§c§dbutils.fs§/c§ operations are not atomic — a failed §c§cp§/c§ may leave a partial file. Always validate after copy with a size or checksum check",
    "The DBFS root (§c§dbfs:/FileStore§/c§) and mounts (§c§/mnt§/c§) are deprecated, and new workspaces are created without them. Use volumes",
    "§c§rm(recurse=True)§/c§ deletes without asking and can't be undone"
  ],
  doc: "https://docs.databricks.com/aws/en/dev-tools/databricks-utils#file-system-utility-dbutilsfs",
  example: String.raw`# List a Volume
files = dbutils.fs.ls("/Volumes/prod/raw/uploads/")
for f in files:
    print(f"{f.name}  {f.size:,} bytes  {f.modificationTime}")

# Copy from landing zone to processed area
dbutils.fs.cp(
    "/Volumes/prod/raw/uploads/data_20240101.csv",
    "/Volumes/prod/processed/data_20240101.csv")

# Move to archive after processing
dbutils.fs.mv(
    "/Volumes/prod/processed/data_20240101.csv",
    "/Volumes/prod/archive/data_20240101.csv")

# Recursive delete of temp directory
dbutils.fs.rm("/Volumes/prod/tmp/scratch/", recurse=True)

# Preview first 512 bytes of a file
print(dbutils.fs.head("/Volumes/prod/raw/config.json", 512))`
},
"dbutils::secrets": {
  summary: "A secret stores a password or API key so it never appears in your code. Secrets live in a workspace secret scope, or in Unity Catalog, where you can grant access to each one and use it from several workspaces. §c§dbutils.secrets.get()§/c§ reads the value, and notebooks show §c§[REDACTED]§/c§ if you try to print it.",
  when_to_use: "Always retrieve credentials via §c§dbutils.secrets.get()§/c§ — never hardcode credentials in notebooks, scripts or Git folders. Use secrets in JDBC connection strings, Spark configs for cloud storage access keys, and API authentication headers.",
  gotchas: [
    "Secrets are redacted in output but are accessible in memory — don't pass them to functions that log their arguments",
    "§c§dbutils.secrets.get()§/c§ only works inside a Databricks notebook or job — it cannot be called from a local IDE or CI system without Databricks Connect",
    "Redaction only catches the exact value: anyone who can run code with the secret can still print it in another form, so limit who may read the scope"
  ],
  doc: "https://docs.databricks.com/aws/en/security/secrets/",
  see: ["c-saveastable"],
  example: String.raw`# Retrieve credentials
db_password  = dbutils.secrets.get(scope="prod-secrets", key="pg-password")
storage_key  = dbutils.secrets.get(scope="prod-secrets", key="adls-access-key")
api_token    = dbutils.secrets.get(scope="prod-secrets", key="slack-webhook")

# The same from Unity Catalog (Databricks Runtime 17.3+)
db_password = dbutils.secrets.get(
    catalog="main", schema="etl", key="pg-password")

# Use in Spark config (for ADLS access)
spark.conf.set(
    "fs.azure.account.key.myadlsaccount.dfs.core.windows.net",
    dbutils.secrets.get("prod-secrets", "adls-key"))

# Use in JDBC connection
jdbc_url = (
    f"jdbc:postgresql://db.company.com:5432/analytics"
    f"?user=etl_user&password={db_password}"
)

# List available scopes and keys (names only — values never exposed)
for scope in dbutils.secrets.listScopes():
    print(f"Scope: {scope.name}")
    for secret in dbutils.secrets.list(scope.name):
        print(f"  Key: {secret.key}")`
},
"dbutils::run & exit notebooks": {
  summary: "§c§dbutils.notebook.run()§/c§ executes another notebook as a sub-job synchronously, passing arguments as a dict and receiving a return value as a string. It can be used for modular notebook pipelines. §c§dbutils.notebook.exit()§/c§ terminates the current notebook and returns a value to the calling notebook or job.",
  when_to_use: "Use §c§dbutils.notebook.run()§/c§ to build fan-out pipelines where a parent notebook triggers child notebooks in parallel (using Python §c§concurrent.futures§/c§). Prefer Lakeflow Jobs (formerly Databricks Workflows) for production — notebook-level orchestration is harder to monitor and retry.",
  gotchas: [
    "§c§dbutils.notebook.run()§/c§ is synchronous and blocks — use §c§concurrent.futures.ThreadPoolExecutor§/c§ to run multiple child notebooks in parallel",
    "Return values from §c§exit()§/c§ are strings only — serialise complex results to JSON: §c§dbutils.notebook.exit(json.dumps(result_dict))§/c§"
  ],
  doc: "https://docs.databricks.com/aws/en/notebooks/notebook-workflows",
  example: String.raw`import json
from concurrent.futures import ThreadPoolExecutor, as_completed

# Define child notebooks to run in parallel
tasks = [
    {"notebook": "./process_region", "params": {"region": "US",   "date": "2024-01-01"}},
    {"notebook": "./process_region", "params": {"region": "EU",   "date": "2024-01-01"}},
    {"notebook": "./process_region", "params": {"region": "APAC", "date": "2024-01-01"}},
]

def run_notebook(task):
    result = dbutils.notebook.run(
        task["notebook"],
        timeout_seconds=3600,
        arguments=task["params"])
    return json.loads(result)

# Run all regions in parallel
with ThreadPoolExecutor(max_workers=3) as executor:
    futures = {executor.submit(run_notebook, t): t for t in tasks}
    for future in as_completed(futures):
        print(future.result())

# In a child notebook, signal completion:
# dbutils.notebook.exit(json.dumps({"status": "ok", "rows": row_count}))`
},
"dbutils::help": {
  summary: "§c§dbutils.help()§/c§ and the module-level §c§.help()§/c§ methods print inline documentation for every command in that module, including parameter names and types. This is the fastest way to discover available commands without leaving the notebook.",
  when_to_use: "Run §c§dbutils.help()§/c§ whenever you're unsure what's available. Run §c§dbutils.fs.help()§/c§, §c§dbutils.secrets.help()§/c§ etc. for command-specific docs. §c§dbutils.library.restartPython()§/c§ is the correct way to restart the Python process after pip installs.",
  gotchas: [
    "§c§dbutils.library.restartPython()§/c§ resets all Python state — any DataFrames, variables, and imports defined before the restart are gone",
    "Help output is printed to stdout — in Databricks notebooks it appears inline; in automated jobs it goes to driver logs"
  ],
  doc: "https://docs.databricks.com/aws/en/dev-tools/databricks-utils",
  example: String.raw`# Discover all available dbutils modules
dbutils.help()
# Output: fs, secrets, widgets, notebook, library, ...

# Get commands for a specific module
dbutils.fs.help()
dbutils.secrets.help()
dbutils.widgets.help()
dbutils.notebook.help()

# Restart Python after %pip install (all state is reset)
dbutils.library.restartPython()

# Put it at the end of the install cell: the cells below
# then start with a fresh Python and the new versions`
},

// ── delta lake ──────────────────────────────────────────────────
"delta lake::read & write": {
  summary: "Delta Lake is a storage layer built on Parquet that adds ACID transactions, schema enforcement, time travel, and audit history to data lakes. In Databricks, §c§delta§/c§ is the default format for all tables. Data is stored as Parquet files plus a §c§_delta_log/§/c§ directory containing JSON transaction logs. §c§DeltaTable.forName()§/c§ / §c§forPath()§/c§ creates a handle for DML operations.",
  when_to_use: "Use Delta for all tables in Databricks — it is the default and provides ACID guarantees, schema evolution, and time travel at no extra cost. Use §c§spark.read.table()§/c§ for Unity Catalog tables (3-part name), §c§forPath()§/c§ for path-based access.",
  gotchas: [
    "Tables created with §c§saveAsTable()§/c§ are managed — dropping the table also deletes the data. §c§save(path)§/c§ only writes files; a table created over them with §c§LOCATION§/c§ is external, and dropping it keeps the data",
    "Schema enforcement is enabled by default — writing a DataFrame with extra or mismatched columns raises an §c§AnalysisException§/c§. Use §c§mergeSchema§/c§ or §c§overwriteSchema§/c§ options to evolve the schema",
    "Partitioning is set when the table is created. Appending with a different §c§partitionBy()§/c§ is an error"
  ],
  doc: "https://docs.databricks.com/aws/en/delta/",
  see: ["c-write"],
  example: String.raw`from delta.tables import DeltaTable
from pyspark.sql import functions as F

# Read from Unity Catalog (3-part name)
df = spark.read.table("prod.sales.orders")

# Read from path
df = spark.read.format("delta").load("abfss://container@account/delta/orders/")

# Write with schema evolution enabled
(df.write
   .format("delta")
   .mode("overwrite")
   .option("overwriteSchema", "true")
   .saveAsTable("prod.sales.orders"))

# Append new rows (the columns must match)
(new_df.write
    .format("delta")
    .mode("append")
    .saveAsTable("prod.sales.orders"))

# Get DeltaTable handle for DML
dt = DeltaTable.forName(spark, "prod.sales.orders")`
},
"delta lake::update, delete & merge": {
  summary: "Delta Lake's DML API provides §c§update()§/c§, §c§delete()§/c§, and §c§merge()§/c§ as first-class operations. §c§merge()§/c§ (UPSERT) is the most powerful — it atomically compares a source DataFrame against the target table and applies matched/not-matched conditions. All operations write new Parquet files and record the change in the transaction log; old files are retained for time travel until §c§VACUUM§/c§ runs.",
  when_to_use: "Use §c§merge()§/c§ for CDC (Change Data Capture) where you receive updates and inserts together. Use §c§delete()§/c§ for GDPR right-to-erasure workflows. Use §c§update()§/c§ for simple field corrections. In Lakeflow Spark Declarative Pipelines, the §c§AUTO CDC§/c§ APIs (§c§create_auto_cdc_flow()§/c§, formerly §c§apply_changes()§/c§) automate SCD Type 1/2 without hand-writing merge logic.",
  gotchas: [
    "Delta merge requires two passes over source data — if your source uses non-deterministic functions like §c§current_timestamp()§/c§, cache the source DataFrame first to ensure consistency",
    "§c§whenMatchedUpdateAll()§/c§ / §c§whenNotMatchedInsertAll()§/c§ fail if the source is missing a target column, and ignore extra source columns unless schema evolution is on — map columns explicitly when schemas differ",
    "For declarative pipeline CDC, prefer §c§AUTO CDC§/c§ over a manual §c§merge()§/c§ — it handles ordering, SCD type, and out-of-order events for you",
    "§c§MERGE§/c§ fails if several source rows match the same target row — remove duplicates from the source first",
    "To let new source columns be added to the target, call §c§.withSchemaEvolution()§/c§ before §c§.execute()§/c§"
  ],
  doc: "https://docs.databricks.com/aws/en/delta/merge",
  example: String.raw`from delta.tables import DeltaTable
from pyspark.sql import functions as F

dt = DeltaTable.forName(spark, "prod.sales.customers")

# UPSERT: update existing customers, insert new ones
(dt.alias("target")
   .merge(
       updates_df.alias("source"),
       "target.customer_id = source.customer_id"
   )
   .whenMatchedUpdate(set={
       "email":      "source.email",
       "updated_at": "source.updated_at",
       "ltv":        "target.ltv + source.new_revenue",
   })
   .whenNotMatchedInsert(values={
       "customer_id": "source.customer_id",
       "email":       "source.email",
       "created_at":  "source.created_at",
       "ltv":         "source.new_revenue",
   })
   .execute()
)

# Delete (GDPR erasure)
dt.delete(F.col("opt_out") == True)

# Conditional update
dt.update(
    condition=F.col("status") == "trial",
    set={"status": F.lit("expired")}
)`
},
"delta lake::time travel": {
  summary: "Delta Lake retains all previous versions of a table in the transaction log and underlying Parquet files. You can query any past version by version number or timestamp. §c§RESTORE TABLE§/c§ rolls the table back to a previous state. History is queryable via §c§DeltaTable.history()§/c§ or §c§DESCRIBE HISTORY§/c§.",
  when_to_use: "Use time travel to audit data changes, recover from accidental deletes/overwrites, reproduce past reports, and compare data between pipeline runs. Version numbers are stable; timestamps are approximations — prefer version numbers for reproducibility.",
  gotchas: [
    "Time travel only works within the retention period — once §c§VACUUM§/c§ runs, old files are deleted and older versions become inaccessible. Default retention is 7 days (168 hours)",
    "Querying old versions can be slow if many files have been compacted since — the file list in old transaction log entries may reference many small files"
  ],
  doc: "https://docs.databricks.com/aws/en/tables/history",
  example: String.raw`# Query version 3 of the table
df_v3 = (spark.read
    .format("delta")
    .option("versionAsOf", 3)
    .table("prod.sales.orders"))

# Query table as it was on a specific date
df_jan = (spark.read
    .format("delta")
    .option("timestampAsOf", "2024-01-31 23:59:59")
    .table("prod.sales.orders"))

# Compare current vs previous version
current  = spark.read.table("prod.sales.orders")
previous = spark.read.format("delta").option("versionAsOf", 5).table("prod.sales.orders")
new_rows = current.subtract(previous)

# View full history (operation, user, timestamp, metrics)
from delta.tables import DeltaTable
dt = DeltaTable.forName(spark, "prod.sales.orders")
display(dt.history())

# Restore to version 10 (SQL)
spark.sql("RESTORE TABLE prod.sales.orders VERSION AS OF 10")`
},
"delta lake::change data feed": {
  summary: "The change data feed records which rows were inserted, updated or deleted in a Delta table. Downstream jobs can read just the changes instead of comparing the whole table. An update appears as two rows: the values before (§c§update_preimage§/c§) and after (§c§update_postimage§/c§).",
  when_to_use: "Use it to update a summary table from only the changed rows, to send changes to another system, or to keep an audit trail. If your source only ever gets new rows, a normal stream is simpler.",
  gotchas: [
    "On Databricks Runtime 19+, Unity Catalog tables with row tracking have an automatic change feed: skip the table property and use the same reading code. Turn the property off first, as the two can't be combined",
    "With the table property, only changes made after you set it are recorded",
    "§c§VACUUM§/c§ also deletes old change data, so read it within the retention period (7 days by default)",
    "A stream over a table with updates or deletes fails without the change feed (or an option to skip them)",
    "Asking for a version from before the feature was on raises an error"
  ],
  doc: "https://docs.databricks.com/aws/en/tables/features/change-data-feed",
  see: ["c-stream"],
  example: String.raw`from delta.tables import DeltaTable
from pyspark.sql import functions as F

spark.sql("""
    CREATE OR REPLACE TABLE sales (id INT, amount INT) USING DELTA
    TBLPROPERTIES (delta.enableChangeDataFeed = true)
""")
spark.sql("INSERT INTO sales VALUES (1, 100), (2, 200)")    # version 1
spark.sql("UPDATE sales SET amount = 250 WHERE id = 2")     # version 2
spark.sql("DELETE FROM sales WHERE id = 1")                 # version 3

# Batch: every change from version 2 on
changes = (spark.read
    .option("readChangeFeed", "true")
    .option("startingVersion", 2)
    .table("sales"))
(changes.select("id", "amount", "_change_type", "_commit_version")
    .orderBy("_commit_version", F.desc("_change_type")).show())
# +---+------+----------------+---------------+
# | id|amount|    _change_type|_commit_version|
# +---+------+----------------+---------------+
# |  2|   200| update_preimage|              2|
# |  2|   250|update_postimage|              2|
# |  1|   100|          delete|              3|
# +---+------+----------------+---------------+

# Stream: process only the changes, run after run
(spark.readStream
    .option("readChangeFeed", "true")
    .option("startingVersion", 1)
    .table("sales")
    .filter("_change_type != 'update_preimage'")
    .writeStream.format("delta")
    .option("checkpointLocation", "chk/sales_changes")
    .trigger(availableNow=True)
    .toTable("sales_changes")
    .awaitTermination())
print(spark.table("sales_changes").count())    # 4`
},
"delta lake::optimize & vacuum": {
  summary: "§c§OPTIMIZE§/c§ compacts small Parquet files into larger ones (default target about 1GB). §c§ZORDER BY§/c§ co-locates data with similar values in the same files, enabling data skipping for filtered queries — up to 100× speedup on large tables. §c§VACUUM§/c§ deletes Parquet files no longer referenced by the transaction log, reclaiming storage (retention defaults to 7 days). §c§VACUUM … LITE§/c§ finds them in the transaction log instead of listing the whole folder, which is faster on large tables. On current Databricks, liquid clustering (§c§CLUSTER BY§/c§) is the recommended alternative to §c§ZORDER§/c§, and predictive optimization (on by default) runs §c§OPTIMIZE§/c§, §c§VACUUM§/c§ and §c§ANALYZE§/c§ for you on Unity Catalog managed tables.",
  when_to_use: "For new tables, prefer liquid clustering (§c§CLUSTER BY§/c§) over §c§ZORDER§/c§ — it is incremental and needs no partitioning. For Unity Catalog managed tables, leave the upkeep to predictive optimization and remove your own scheduled §c§OPTIMIZE§/c§ jobs. On legacy tables still using §c§ZORDER§/c§, run §c§OPTIMIZE ZORDER BY§/c§ after large appends; use §c§OPTIMIZE FULL§/c§ (DBR 16.0+) to fully recluster after changing clustering keys.",
  gotchas: [
    "Never run §c§VACUUM§/c§ with retention < 7 days (168 hours) if concurrent readers exist — they may be referencing files being deleted, causing read failures",
    "Z-ordering is only effective on columns with reasonable cardinality and that appear in §c§WHERE§/c§ filters — don't Z-order boolean or very low-cardinality columns",
    "Predictive optimization ignores Z-ordered files when it runs §c§OPTIMIZE§/c§ — migrate legacy tables to liquid clustering to benefit fully from automatic maintenance"
  ],
  doc: "https://docs.databricks.com/aws/en/tables/operations/optimize",
  see: ["c-cache"],
  example: String.raw`# Preferred (current): liquid clustering — incremental, no partitions
spark.sql("OPTIMIZE prod.sales.orders")   # clusters by table's CLUSTER BY keys

# Fully recluster after changing keys (DBR 16.0+, CLUSTER BY tables only)
spark.sql("OPTIMIZE prod.sales.orders FULL")

# Legacy tables still on Z-order:
spark.sql("""
    OPTIMIZE prod.sales.orders
    ZORDER BY (customer_id, order_date)
""")

# Clean up old files (safe default: 7+ days)
spark.sql("VACUUM prod.sales.orders RETAIN 168 HOURS")

# Python API equivalent
from delta.tables import DeltaTable
dt = DeltaTable.forName(spark, "prod.sales.orders")
dt.vacuum(168)   # 168 hours = 7 days

# Table health check
spark.sql("DESCRIBE DETAIL prod.sales.orders").select(
    "numFiles", "sizeInBytes", "partitionColumns").show()

# Unity Catalog managed tables: predictive optimization does all of
# this for you. It is on by default; to switch it on by hand:
spark.sql("ALTER TABLE prod.sales.orders ENABLE PREDICTIVE OPTIMIZATION")`
},
"delta lake::create tables (ddl)": {
  summary: "Delta tables can be created with SQL DDL (§c§CREATE TABLE ... USING DELTA§/c§), the DataFrame writer (§c§saveAsTable()§/c§), or the §c§DeltaTableBuilder§/c§ API. Managed tables store data in the metastore's default location. External tables use a specified §c§LOCATION§/c§ and data persists if the table is dropped. Current Databricks recommends §c§CLUSTER BY (cols)§/c§ (liquid clustering) or §c§CLUSTER BY AUTO§/c§ instead of §c§PARTITIONED BY§/c§ for most tables. §c§SHALLOW CLONE§/c§ creates a metadata-only copy; §c§DEEP CLONE§/c§ copies all data files.",
  when_to_use: "Prefer §c§CLUSTER BY§/c§ over §c§PARTITIONED BY§/c§ unless you have a specific partitioning need (e.g. regulatory data separation). Use §c§CLUSTER BY AUTO§/c§ on Unity Catalog managed tables to let predictive optimization pick keys. Use §c§CREATE TABLE ... LOCATION§/c§ for external tables; use §c§SHALLOW CLONE§/c§ for cheap dev/test copies.",
  gotchas: [
    "Dropping a managed table deletes the underlying data permanently. Dropping an external table only removes the metadata — data files remain at the §c§LOCATION§/c§",
    "§c§SHALLOW CLONE§/c§ references production data files — writes to the clone write new files, but reads fall back to the source files until data is changed",
    "Liquid clustering and §c§PARTITIONED BY§/c§ are mutually exclusive — a table uses one or the other, not both. Max 4 clustering keys (2–3 is the useful maximum)"
  ],
  doc: "https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-syntax-ddl-create-table-using",
  example: String.raw`# Managed Delta table with liquid clustering
spark.sql("""
    CREATE TABLE IF NOT EXISTS prod.sales.orders (
        order_id    BIGINT        NOT NULL,
        customer_id BIGINT        NOT NULL,
        order_date  DATE,
        status      STRING,
        revenue     DOUBLE
    )
    USING DELTA
    CLUSTER BY (order_date, customer_id)
    COMMENT 'Customer orders — liquid clustering (preferred)'
""")

# CLUSTER BY AUTO: let predictive optimization choose keys (UC managed)
spark.sql("""
    CREATE TABLE IF NOT EXISTS prod.sales.orders_auto (
        order_id BIGINT, customer_id BIGINT, order_date DATE
    ) USING DELTA CLUSTER BY AUTO
""")

# External table pointing to existing Delta path
spark.sql("""
    CREATE TABLE IF NOT EXISTS prod.sales.orders_ext
    USING DELTA
    LOCATION 'abfss://container@account/delta/orders/'
""")

# Cheap clone for dev testing
spark.sql("""
    CREATE TABLE dev.sales.orders_clone
    SHALLOW CLONE prod.sales.orders
""")

# DeltaTableBuilder API (more Pythonic)
from delta.tables import DeltaTable
(DeltaTable.createIfNotExists(spark)
   .tableName("prod.sales.events")
   .addColumn("event_id",   "BIGINT",  nullable=False)
   .addColumn("event_type", "STRING")
   .addColumn("ts",         "TIMESTAMP")
   .partitionedBy("event_type")
   .execute())`
},
"delta lake::auto-optimize": {
  summary: "Auto-optimize has two components: §c§optimizeWrite§/c§ coalesces small task outputs into larger files during writes (targeting 128MB+), reducing the small-files problem without a separate §c§OPTIMIZE§/c§ run. §c§autoCompact§/c§ triggers a lightweight §c§OPTIMIZE§/c§ after writes when the number of files in a partition exceeds a threshold. On Unity Catalog managed tables, predictive optimization now handles this automatically — manual auto-optimize properties are mainly for external tables or non-UC setups.",
  when_to_use: "On Unity Catalog managed tables, prefer enabling predictive optimization instead of setting these manually. For external or non-UC tables, enable §c§optimizeWrite§/c§ on tables with frequent small appends (streaming, incremental loads) and §c§autoCompact§/c§ on frequently-read tables that tolerate a small write-latency increase.",
  gotchas: [
    "§c§autoCompact§/c§ runs synchronously as part of the write transaction and adds latency — disable it for latency-sensitive streaming sinks",
    "These settings persist in table properties and apply to all writers — communicate changes to other teams using the table",
    "On UC managed tables these properties are largely superseded by predictive optimization; setting both is redundant",
    "For §c§autoCompact§/c§, use §c§auto§/c§ rather than §c§true§/c§: §c§true§/c§ always aims for 128 MB files, §c§auto§/c§ picks a size that suits the table"
  ],
  doc: "https://docs.databricks.com/aws/en/tables/tune-file-size",
  example: String.raw`# Enable per-table (persisted in Delta log)
spark.sql("""
    ALTER TABLE prod.sales.orders SET TBLPROPERTIES (
        'delta.autoOptimize.optimizeWrite' = 'true',
        'delta.autoOptimize.autoCompact'   = 'auto'
    )
""")

# Enable as session default for all new tables
spark.conf.set(
    "spark.databricks.delta.properties.defaults.autoOptimize.optimizeWrite",
    "true")
spark.conf.set(
    "spark.databricks.delta.properties.defaults.autoOptimize.autoCompact",
    "auto")

# For streaming: enable optimizeWrite only (autoCompact adds latency)
spark.sql("""
    ALTER TABLE prod.events.stream_sink SET TBLPROPERTIES (
        'delta.autoOptimize.optimizeWrite' = 'true',
        'delta.autoOptimize.autoCompact'   = 'false'
    )
""")`
},
"delta lake::liquid clustering": {
  summary: "Liquid clustering replaces §c§PARTITIONED BY§/c§ + §c§ZORDER§/c§ with a single §c§CLUSTER BY§/c§ clause. It organises data by clustering keys using an incremental Hilbert-curve algorithm — §c§OPTIMIZE§/c§ only rewrites newly-written data, not the whole table. Generally available for Delta tables on DBR 15.4 LTS+. §c§CLUSTER BY AUTO§/c§ (UC managed tables, DBR 15.4 LTS+) lets predictive optimization choose and adapt keys from your query history.",
  when_to_use: "Databricks recommends liquid clustering for all new tables, including streaming tables and materialized views. Use manual §c§CLUSTER BY (cols)§/c§ when you know your filter columns; use §c§CLUSTER BY AUTO§/c§ on UC managed tables to let Databricks decide. Unlike partitioning, you can change clustering keys later without rewriting existing data.",
  gotchas: [
    "Maximum 4 clustering keys; the useful maximum is usually 2–3 (Hilbert encoding loses locality as dimensions grow)",
    "Liquid clustering and §c§PARTITIONED BY§/c§ are mutually exclusive — you cannot combine them on one table",
    "After changing clustering keys, run §c§OPTIMIZE FULL§/c§ (DBR 16.0+) once to recluster all existing data; regular §c§OPTIMIZE§/c§ only clusters new data",
    "§c§CLUSTER BY AUTO§/c§ requires predictive optimization and must be re-specified in §c§CREATE OR REPLACE§/c§ or it is turned off",
    "An existing partitioned table can be converted in place with §c§ALTER TABLE t REPLACE PARTITIONED BY WITH CLUSTER BY (cols)§/c§ (Databricks Runtime 18.1+)"
  ],
  doc: "https://docs.databricks.com/aws/en/tables/clustering",
  see: ["c-explain"],
  example: String.raw`-- Create with manual clustering keys
CREATE TABLE prod.sales.events (
    event_ts TIMESTAMP, user_id BIGINT, event STRING
) USING DELTA
CLUSTER BY (event_ts, user_id);

-- Or let Databricks choose & adapt keys (UC managed)
CREATE TABLE prod.sales.events_auto (
    event_ts TIMESTAMP, user_id BIGINT
) USING DELTA CLUSTER BY AUTO;

-- Change clustering keys later (no rewrite until OPTIMIZE)
ALTER TABLE prod.sales.events CLUSTER BY (user_id);

-- Cluster new data (incremental)
OPTIMIZE prod.sales.events;

-- Fully recluster after a key change (DBR 16.0+)
OPTIMIZE prod.sales.events FULL;

-- Recluster a subset by predicate (DBR 18.1+)
OPTIMIZE prod.sales.events FULL WHERE event_ts >= '2025-01-01';

-- ── Python version (DBR 14.3 LTS+), in a Python cell ──
(DeltaTable.create(spark)
   .tableName("prod.sales.events_py")
   .addColumn("event_ts", "TIMESTAMP")
   .addColumn("user_id",  "BIGINT")
   .clusterBy("event_ts", "user_id")
   .execute())`
},

// ── unity catalog ───────────────────────────────────────────────
"unity catalog::catalogs & schemas": {
  summary: "Unity Catalog introduces a three-level namespace: §c§catalog.schema.table§/c§. A catalog is the top-level container (e.g. §c§prod§/c§, §c§dev§/c§). A schema is a logical grouping within a catalog (formerly called 'database'). This replaces Hive Metastore's two-level §c§database.table§/c§. Unity Catalog is the central governance layer for all Databricks data assets and is the default for new workspaces; attribute-based access control (ABAC) can hide rows or mask columns based on tags.",
  when_to_use: "Always use the fully-qualified three-part name in production pipelines to be explicit about which catalog/environment you're reading from or writing to. Use §c§USE CATALOG§/c§ / §c§USE SCHEMA§/c§ to set a default context in interactive notebooks.",
  gotchas: [
    "Hive Metastore tables use a two-part name (§c§db.table§/c§) — migrating to Unity Catalog requires updating all references to three-part names",
    "§c§SHOW TABLES§/c§ without arguments shows tables in the current catalog/schema context — always specify the catalog/schema explicitly in production code"
  ],
  doc: "https://docs.databricks.com/aws/en/data-governance/unity-catalog/",
  see: ["c-catalog"],
  example: String.raw`# Fully-qualified reads and writes
df = spark.read.table("prod.sales.orders")
df.write.mode("overwrite").saveAsTable("dev.sales.orders_test")

# Set session context for interactive work
spark.sql("USE CATALOG prod")
spark.sql("USE SCHEMA sales")
# Now can use short names in this session
df = spark.read.table("orders")

# Cross-catalog join (Unity Catalog makes this seamless)
result = spark.sql("""
    SELECT o.order_id, c.email, p.name AS product
    FROM prod.sales.orders    o
    JOIN prod.customers.users c USING (customer_id)
    JOIN prod.catalog.products p USING (product_id)
    WHERE o.order_date = CURRENT_DATE
""")

spark.sql("SHOW TABLES IN prod.sales").show()`
},
"unity catalog::volumes": {
  summary: "Unity Catalog Volumes are the governed storage layer for non-tabular files (CSV, JSON, images, models, config files) within the Unity Catalog namespace. They use the path format §c§/Volumes/catalog/schema/volume/§/c§. Volumes provide the same access control (GRANT/REVOKE) as tables, replacing raw DBFS mounts for new data.",
  when_to_use: "Use Volumes for all new non-tabular file storage in Databricks — raw ingestion landing zones, ML model artifacts, configuration files, and reference data. Volumes have audited access through the §c§READ VOLUME§/c§ and §c§WRITE VOLUME§/c§ privileges, which raw DBFS mounts lack.",
  gotchas: [
    "Volume paths (§c§/Volumes/...§/c§) work with §c§spark.read§/c§, §c§dbutils.fs§/c§ and Python's §c§open()§/c§ — use them like normal file paths",
    "DBFS mounts (§c§/mnt/...§/c§) are legacy — they bypass Unity Catalog governance. Migrate to Volumes for all new data assets"
  ],
  doc: "https://docs.databricks.com/aws/en/volumes/",
  see: ["c-fromfiles"],
  example: String.raw`# Read a CSV from a Volume (full path)
df = spark.read.csv(
    "/Volumes/prod/raw_ingestion/uploads/customers_20240101.csv",
    header=True, inferSchema=False, schema=customer_schema)

# Save a model file to a Volume
import joblib, json
joblib.dump(model, "/Volumes/prod/ml_models/churn/v3/model.joblib")

# List files using dbutils
for f in dbutils.fs.ls("/Volumes/prod/raw_ingestion/uploads/"):
    print(f.name, f.size)

# Python file I/O also works on Volume paths
with open("/Volumes/prod/config/pipeline_config.json") as f:
    config = json.load(f)`
},
"unity catalog::grants": {
  summary: "Unity Catalog uses SQL GRANT/REVOKE statements for fine-grained access control on catalogs, schemas, tables, views, and volumes. Privileges include §c§SELECT§/c§, §c§MODIFY§/c§, §c§ALL PRIVILEGES§/c§, §c§CREATE TABLE§/c§, §c§USE CATALOG§/c§, §c§USE SCHEMA§/c§. Grants can target users, service principals, or groups.",
  when_to_use: "Grant §c§SELECT§/c§ on tables to analyst groups. Grant §c§MODIFY§/c§ to ETL service principals. Grant §c§USE CATALOG§/c§ and §c§USE SCHEMA§/c§ alongside any table-level grant — without them, users cannot navigate to the table even if they have SELECT on it.",
  gotchas: [
    "A user needs §c§USE CATALOG§/c§ and §c§USE SCHEMA§/c§ as well as the table privilege — with only §c§SELECT§/c§ on the table, queries fail with a permission error",
    "Privileges are inherited: a grant on a schema or catalog covers every current and future table inside it. Grant at the narrowest level that works"
  ],
  doc: "https://docs.databricks.com/aws/en/data-governance/unity-catalog/manage-privileges/",
  example: `-- Grant read access to analysts group
GRANT USE CATALOG ON CATALOG prod TO \`data-analysts\`;
GRANT USE SCHEMA  ON SCHEMA prod.sales TO \`data-analysts\`;
GRANT SELECT      ON TABLE prod.sales.orders TO \`data-analysts\`;

-- Grant write access to ETL service principal
GRANT MODIFY ON TABLE prod.sales.orders
    TO \`etl-service-principal\`;

-- Every table in a schema, including future ones
GRANT SELECT ON SCHEMA prod.sales
    TO \`data-analysts\`;

-- Revoke access
REVOKE SELECT ON TABLE prod.sales.pii_data FROM \`data-analysts\`;

-- Audit who has access
SHOW GRANTS ON TABLE prod.sales.orders;
SHOW GRANTS ON SCHEMA prod.sales;`
},

// ── paths & sql ─────────────────────────────────────────────────
"paths & sql::path prefixes": {
  summary: "Databricks uses several path namespaces: §c§/Volumes/§/c§ for Unity Catalog volumes, §c§/Workspace/§/c§ for notebooks and project files, §c§dbfs:/§/c§ for the deprecated Databricks File System, and native cloud storage URIs (§c§s3://§/c§, §c§abfss://§/c§, §c§gs://§/c§). The §c§file:/§/c§ prefix accesses the local driver node filesystem (not distributed). All Spark APIs and §c§dbutils.fs§/c§ understand all these schemes.",
  when_to_use: "Use §c§/Volumes/§/c§ for all new data in Databricks. Use native cloud URIs (§c§s3://§/c§, §c§abfss://§/c§) for cross-platform pipelines or when accessing data outside Databricks. Use §c§file:/§/c§ only for driver-local temp files.",
  gotchas: [
    "Azure ADLS Gen2 uses §c§abfss://§/c§ (note the double §c§s§/c§) — using the older §c§wasbs://§/c§ scheme works but bypasses AAD-based auth",
    "§c§file:/§/c§ paths exist only on the driver, so §c§spark.read§/c§ can't find them from the workers",
    "New workspaces are created without the DBFS root and mounts"
  ],
  doc: "https://docs.databricks.com/aws/en/files/",
  example: String.raw`# Unity Catalog Volume (recommended for new data)
df = spark.read.parquet("/Volumes/prod/processed/events/")

# Native S3 (with instance profile or IAM role auth)
df = spark.read.parquet("s3://my-company-bucket/data/events/")

# Azure ADLS Gen2 (with service principal auth)
spark.conf.set(
    "fs.azure.account.oauth2.client.id.myaccount.dfs.core.windows.net",
    dbutils.secrets.get("scope", "sp-client-id"))
df = spark.read.parquet(
    "abfss://container@myaccount.dfs.core.windows.net/data/")

# GCS
df = spark.read.parquet("gs://my-gcs-bucket/data/events/")

# Legacy DBFS (deprecated; new workspaces don't have it)
df = spark.read.csv("dbfs:/FileStore/tables/legacy_data.csv")

# Driver-local file (read with Python, then createDataFrame)
with open("/tmp/config.json") as f:
    config = json.load(f)`
},
"paths & sql::spark.sql() in jobs": {
  summary: "Many Databricks features, such as grants, clustering and predictive optimization, are managed with SQL, so §c§spark.sql()§/c§ appears in most jobs. Pass values as named parameters (§c§:start§/c§) and table names through §c§IDENTIFIER(:name)§/c§. The result is always a DataFrame.",
  when_to_use: "Use §c§spark.sql()§/c§ for table definitions, grants and queries that are clearer in SQL. Delta maintenance works in SQL or through §c§DeltaTable§/c§ methods (§c§optimize()§/c§, §c§vacuum()§/c§, §c§restoreToVersion()§/c§).",
  gotchas: [
    "§c§spark.sql()§/c§ runs DDL and DML (§c§CREATE§/c§, §c§INSERT§/c§, §c§OPTIMIZE§/c§) immediately. Only queries are lazy — a §c§SELECT§/c§ runs when you call an action such as §c§.show()§/c§",
    "Never put outside input into a query with an f-string — use §c§args=§/c§. A parameter can't stand for a table or column name by itself: wrap it in §c§IDENTIFIER()§/c§"
  ],
  doc: "https://docs.databricks.com/aws/en/sql/language-manual/sql-ref-names-identifier-clause",
  see: ["c-sql"],
  example: String.raw`# Settings for one run
table = "prod.sales.orders"
start_date, end_date = "2026-01-01", "2026-03-31"

# Values and table name as parameters: safe and easy to read
df = spark.sql("""
    SELECT *
    FROM IDENTIFIER(:tbl)
    WHERE order_date BETWEEN :start AND :end
      AND status != 'cancelled'
""", args={"tbl": table, "start": start_date, "end": end_date})

# A DataFrame can go straight into the query (Spark 3.3+)
top = spark.sql("SELECT region, sum(revenue) AS total FROM {orders} GROUP BY region",
                orders=df)

# Backup, upkeep and clean-up
spark.sql("CREATE OR REPLACE TABLE dev.sales.orders_backup DEEP CLONE prod.sales.orders")
spark.sql("OPTIMIZE prod.sales.orders")
spark.sql("VACUUM prod.sales.orders RETAIN 168 HOURS")
spark.sql("DROP TABLE IF EXISTS dev.sales.orders_temp")
spark.sql("TRUNCATE TABLE dev.sales.orders_staging")`
},

// ── ingestion & pipelines ───────────────────────────────────────
"ingestion & pipelines::auto loader": {
  summary: "Auto Loader (§c§cloudFiles§/c§) loads new files from cloud storage exactly once and remembers what it has seen. It works out the schema, notices new columns, and keeps values that don't fit in a §c§_rescued_data§/c§ column so nothing is lost.",
  when_to_use: "Use it for every folder that keeps receiving files. Run it with §c§availableNow§/c§ as a scheduled job, or inside a Lakeflow pipeline, which manages the schema and checkpoint locations for you. For one small one-off load, §c§spark.read§/c§ is enough.",
  gotchas: [
    "When a new column appears, the stream stops once with an error, saves the new schema, and works after a restart — set the job to retry",
    "JSON and CSV columns are all read as text unless you set §c§cloudFiles.inferColumnTypes§/c§ to §c§true§/c§ or give §c§cloudFiles.schemaHints§/c§",
    "A file that is overwritten in place isn't loaded again by default",
    "In a very large folder, file events (§c§cloudFiles.useManagedFileEvents§/c§) find new files faster than listing the folder"
  ],
  doc: "https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/",
  see: ["c-stream", "c-fromfiles"],
  example: String.raw`from pyspark.sql import functions as F

source = "/Volumes/prod/raw/orders/"
chk    = "/Volumes/prod/bronze/_checkpoints/orders"

raw = (spark.readStream
    .format("cloudFiles")
    .option("cloudFiles.format", "json")
    .option("cloudFiles.schemaLocation", chk)
    .option("cloudFiles.inferColumnTypes", "true")
    .option("cloudFiles.schemaHints", "order_id BIGINT, amount DECIMAL(18,2)")
    .load(source))

(raw
    # Note where each row came from: useful when a file is bad
    .select("*",
            F.col("_metadata.file_path").alias("source_file"),
            F.current_timestamp().alias("loaded_at"))
    .writeStream
    .option("checkpointLocation", chk)
    .option("mergeSchema", "true")          # let new columns in
    .trigger(availableNow=True)             # process what's new, then stop
    .toTable("prod.bronze.orders"))

# Rows with values that didn't fit the schema
spark.table("prod.bronze.orders").filter("_rescued_data IS NOT NULL").show()`
},
"ingestion & pipelines::lakeflow pipelines": {
  summary: "Lakeflow Spark Declarative Pipelines (formerly Delta Live Tables / DLT) is Databricks' declarative ETL framework — you define tables/views and Databricks manages orchestration, dependencies, and incremental refresh. The Python module was renamed: §c§import dlt§/c§ becomes §c§from pyspark import pipelines as dp§/c§. §c§@dlt.table§/c§ is now §c§@dp.table§/c§ (streaming tables) and §c§@dp.materialized_view§/c§ (materialized views). Existing DLT code still runs unchanged. The core is now part of open-source Spark (4.1+) as Spark Declarative Pipelines.",
  when_to_use: "Use declarative pipelines for production ETL where you want managed dependency resolution, data-quality expectations, and automatic incremental processing rather than hand-orchestrated jobs. Use the §c§AUTO CDC§/c§ APIs (§c§create_auto_cdc_flow()§/c§) for change-data-capture with automatic SCD Type 1/2 handling.",
  gotchas: [
    "The rename is backward-compatible: §c§import dlt§/c§ and §c§@dlt.table§/c§ still work, but new code should use §c§from pyspark import pipelines as dp§/c§",
    "§c§APPLY CHANGES§/c§ / §c§apply_changes()§/c§ are superseded by §c§AUTO CDC§/c§ / §c§create_auto_cdc_flow()§/c§ (same signature); Databricks recommends the new APIs",
    "Run this code as a pipeline, not as a normal notebook cell. The exception is serverless general compute, where §c§@dp.table§/c§ and §c§@dp.materialized_view§/c§ can define standalone tables",
    "In open-source Spark, run pipelines with the §c§spark-pipelines§/c§ command. Auto CDC arrived there in 4.2 (SCD type 2 in 4.3). Expectations and Auto Loader are Databricks-only"
  ],
  doc: "https://docs.databricks.com/aws/en/ldp/",
  see: ["c-stream"],
  example: String.raw`from pyspark import pipelines as dp   # was: import dlt
from pyspark.sql import functions as F

# Streaming table (was @dlt.table)
@dp.table(comment="Raw events, ingested incrementally")
def bronze_events():
    return (spark.readStream
              .format("cloudFiles")
              .option("cloudFiles.format", "json")
              .load("/Volumes/prod/raw/events/"))

# Materialized view (was @dlt.table on a batch query)
@dp.materialized_view(comment="Daily revenue by region")
def gold_daily_revenue():
    return (spark.read.table("silver_orders")
              .groupBy("region", F.to_date("order_ts").alias("day"))
              .agg(F.sum("revenue").alias("revenue")))

# Data-quality expectations
@dp.table
@dp.expect_or_drop("valid_id", "user_id IS NOT NULL")
def silver_events():
    return spark.readStream.table("bronze_events")

# CDC with AUTO CDC (was apply_changes) — create the target first
dp.create_streaming_table("silver_customers")
dp.create_auto_cdc_flow(
    target="silver_customers",
    source="cdc_feed",
    keys=["customer_id"],
    sequence_by=F.col("sequence_num"),
    stored_as_scd_type=2)`
},

});
