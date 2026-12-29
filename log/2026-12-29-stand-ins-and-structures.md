# Stand-ins and the parts of a structure, 29 December

The large detail release came out of its build without any stand-in programs: "'tone' : no such field in structure". Where several programs are laid into one, a name that means two things gets a new one. A structure calls a part of a window `tone`, and another finish has a picture by that name, so the part became `tonePicture` where it is declared and stayed `.tone` where it is read. Parts of a structure keep their names now (`reworded` in `tools/together/lay.ts`). A test fails without this.
