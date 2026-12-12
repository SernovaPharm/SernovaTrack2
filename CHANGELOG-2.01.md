# 2.01

- Fix: importing doctors from Excel crashed with "repNameFinal is not defined" when a rep name was selected (the variable was declared in the wrong function). Present in 1.93 through 2.00; fixed here.
- Removed the same undefined reference from the legacy, unreferenced importDoctors() in dash-data.js.
- No other behaviour changes. Rep app and notifications unchanged from 2.00.
