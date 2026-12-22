from flask import Flask, redirect, render_template

app = Flask(__name__)


@app.get("/")
def index():
    return redirect("/program")


@app.get("/program")
def program():
    return render_template("program.html")


if __name__ == "__main__":
    app.run()
