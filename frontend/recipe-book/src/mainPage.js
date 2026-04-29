import './mainPage.css';
import { useEffect, useState } from 'react';
import { DndContext, useDraggable, useDroppable, useSensor, useSensors, PointerSensor, TouchSensor} from "@dnd-kit/core";

let weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const API = "http://192.168.50.58:9000";

function MainPage({ setHasToken }) {
  const [recipeList, setRecipeList] = useState([]);
  const [displayForm, setDisplayForm] = useState(false);
  const [displayEdit, setDisplayEdit] = useState(false);
  const [editItem, setEditItem] = useState({});

  useEffect(() => {
    async function fetchRecipes() {
      const recipes = await getAllRecipes(setHasToken);
      setRecipeList(recipes);
    }
    fetchRecipes();
  }, []);

  const plannedList = getPlannedRecipes(recipeList);
  const previouslyMadeList = recipeList.filter(item => !plannedList.includes(item));

  let map = new Map();
  plannedList.forEach(item => {
    const [y, m, d] = item.planned.split("-").map(Number);
    const weekday = new Date(y, m-1, d).getDay();

    map.set(weekday, item);
  });

  let previouslyMadeRecipes = [];
  previouslyMadeList.forEach(item => previouslyMadeRecipes.push(item));

  async function handleDragEnd(event) {
    const { active, over } = event;

    if (!over) return;

    const recipeId = active.id;
    const dayIndex = over.id;

    const today = new Date();
    const currentDay = today.getDay();

    const diff = (dayIndex - currentDay + 7) % 7;

    const newDate = new Date(today);
    newDate.setDate(today.getDate() + diff);

    const formatted = newDate.toLocaleDateString("en-CA");
    console.log(formatted);
    await updatePlannedDate(recipeId, formatted, setHasToken);

    setRecipeList(prev =>
      prev.map(r =>
        r.id === recipeId
          ? { ...r, planned: formatted }
          : r
      )
    );
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150, // long press before drag
        tolerance: 5
      }
    })
  );

  let recipeProps = {
    setEditItem: setEditItem,  
    setDisplayEdit: setDisplayEdit,
    setRecipeList: setRecipeList,
    setHasToken: setHasToken
  };

  let formProps = {
    setDisplayEdit: setDisplayEdit,
    setDisplayForm: setDisplayForm,
    setRecipeList: setRecipeList,
    setHasToken: setHasToken
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className='MainPage'>
        {displayForm ? (
          <AddRecipeForm 
            formProps={formProps}
          />
        ) : (displayEdit ? (
          <EditRecipeForm
            editItem={editItem}
            formProps={formProps}
          />
        ) : (
          <>
            <Banner setDisplayForm={setDisplayForm} />
            <WeekContainer
              weekdayRecipeMap={map}
              recipeProps={recipeProps}
            />
            <PreviousRecipeContainer
              recipeList={previouslyMadeList}
              recipeProps={recipeProps}
            />
          </>
        ))}
      </div>
    </DndContext>
  );
}

function Banner({ setDisplayForm }) {
  return (
    <div className='Banner'>
      <span className='pageTitle'>Recipe Book</span>
      <button className='addRecipe' onClick={() => setDisplayForm(true)}>
        +
      </button>
    </div>
  );
}

function AddRecipeForm({ formProps }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop page refresh

    const formData = {
      title: name,
      url: url
    };

    await saveNewRecipe(formData, formProps.setRecipeList, formProps.setHasToken);
    formProps.setDisplayForm(false);
  };
  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="recipeFormName">Recipe Name:</label><br/>
      <input type="text" id="recipeFormName" name="recipeFormName" onChange={(e) => setName(e.target.value)}/><br/>
      <label htmlFor="recipeFormUrl">Url:</label><br/>
      <input type="text" id="recipeFormUrl" name="recipeFormUrl" onChange={(e) => setUrl(e.target.value)}/><br/>
      <button className='submitFormButton' type='submit'>Add Recipe</button>
      <button className='exitForm' type='button' onClick={() => formProps.setDisplayForm(false)}>Cancel</button>
    </form>
  );
}

function PreviousRecipeContainer({ recipeList, recipeProps }) {
  return (
    <div className='PrevousRecipeContainer'>
      <p>Previously Made</p>
      <div className='recipeList'>
        {recipeList.map(item => (
          <RecipeContainer
            key={item.id}
            id={item.id}
            title={item.title}
            url={item.url}
            recipeProps={recipeProps}
          />
        ))}
      </div>
    </div>
  );
}

// weekdayRecipeMap is a map of DayContainer components,
// which are mapped according to the day of the week they are planned
function WeekContainer({ weekdayRecipeMap, recipeProps }) {
  let today = new Date().getDay()
  let dayContainerList = [];

  for (let i = 0; i < 7; i++) {
    const dayIndex = (today + i) % 7;
    const recipe = weekdayRecipeMap.get(dayIndex);

    dayContainerList.push(
      <DayContainer
        key={dayIndex}
        weekday={weekdays[dayIndex]}
        recipe={recipe}
        dayIndex={dayIndex}
        recipeProps={recipeProps}
      />
    );
  }

  return (
    <div className='WeekContainer'>
      <div>{dayContainerList}</div>
    </div>
  );
}

// Render every day of the week and conditionally render
// a RecipeContainer only if there is a recipe for that day of the week.
function DayContainer({ weekday, recipe, dayIndex, recipeProps }) {
  const { setNodeRef } = useDroppable({
    id: dayIndex
  });

  return (
    <div ref={setNodeRef} className='DayContainer'>
      <p className='weekday'>{weekday}</p>

      {recipe && (
        <RecipeContainer
          id={recipe.id}
          title={recipe.title}
          url={recipe.url}
          recipeProps={recipeProps}
        />
      )}
    </div>
  );
}

function RecipeContainer({ id, title, url, recipeProps }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: id
  });

  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : undefined;

  const item = {
    id: id,
    title: title,
    url: url
  };

  const removePlanned = async () => {
    await updatePlannedDate(id, null, recipeProps.setHasToken);
    const recipe = await getAllRecipes(recipeProps.setHasToken);
    recipeProps.setRecipeList(recipe);
  };

  return (
    <div ref={setNodeRef} style={style} className='RecipeContainer'>

      {/* Drag handle */}
      <span
        {...listeners}
        {...attributes}
        className="dragHandle"
      >
        ☰
      </span>

      {/* Clickable content */}
      <span
        className="url"
        onClick={() => redirect(url)}
      >
        {title}
      </span>

      {/* Edit Button */}
      <span
        className='editRecipe'
        onClick={() => {
          recipeProps.setEditItem(item);
          recipeProps.setDisplayEdit(true);
        }}
      >
        ✎
      </span>

      {/* Remove Button */}
      <span
        className='removeRecipe' 
        onClick={removePlanned}
      >
        ✖
      </span>
    </div>
  );
}

function EditRecipeForm({ editItem, formProps }) {
  const [newName, setNewName] = useState(editItem.title);
  const [newUrl, setNewUrl] = useState(editItem.url);

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop page refresh

    if(newName !== editItem.name) await updateName(editItem.id, newName, formProps.setHasToken);
    if(newUrl !== editItem.url) await updateUrl(editItem.id, newUrl, formProps.setHasToken);
    const recipes = await getAllRecipes(formProps.setHasToken);
    formProps.setRecipeList(recipes);
    formProps.setDisplayEdit(false);
  };
  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="recipeFormName">Recipe Name:</label><br/>
      <input type="text" id="recipeFormName" name="recipeFormName" value={newName} onChange={(e) => setNewName(e.target.value)}/><br/>
      <label htmlFor="recipeFormUrl">Url:</label><br/>
      <input type="text" id="recipeFormUrl" name="recipeFormUrl" value={newUrl} onChange={(e) => setNewUrl(e.target.value)}/><br/>
      <button className='submitFormButton' type='submit'>Update Recipe</button>
      <button className='exitForm' type='button' onClick={() => formProps.setDisplayEdit(false)}>Cancel</button>
    </form>
  );
}

function redirect(url) {
  window.location.href = url;
}

async function getAllRecipes(setHasToken) {
  let  recipeList = []

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API}/getAllRecipes`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if(response.status === 401) {
      setHasToken(false);
    }
    else if(!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    recipeList = data;
  } catch (error) {
    console.error(`Error getting recipes: ${error}`);
  }

  return recipeList
}

function getPlannedRecipes(recipeList) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return recipeList.filter(item => {
    if (!item.planned) return false;

    const [y, m, d] = item.planned.split("-").map(Number);
    const plannedDate = new Date(y, m - 1, d);
    const diff = (plannedDate - today) / (1000 * 60 * 60 * 24);

    return !isNaN(plannedDate) && plannedDate >= today && diff < 7;
  });
}

async function saveNewRecipe(formData, setRecipeList, setHasToken) {
  const url = new URL(`${API}/saveNewRecipe`);

  url.searchParams.append("url", formData.url);
  url.searchParams.append("recipe_name", formData.title);

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if(response.status === 401) {
      setHasToken(false);
    }
    else if(!response.ok) {
      throw new Error("Error saving new recipe");
    }

    const recipes = await getAllRecipes(setHasToken);
    setRecipeList(recipes);
  } catch (error) {
    console.error(error);
  }
}

async function updatePlannedDate(id, planned, setHasToken) {
  const url = new URL(`${API}/updatePlanned`)

  url.searchParams.append("id", id);
  url.searchParams.append("planned", planned);

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(url, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if(response.status === 401) {
      setHasToken(false);
    }
    else if(!response.ok) {
      throw new Error("Error updating planned date. Item will not be saved");
    }
  } catch (error) {
    console.error(error);
  }
}

async function updateName(id, name, setHasToken) {
  const url = new URL(`${API}/updateTitle`)

  url.searchParams.append("id", id);
  url.searchParams.append("title", name);

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(url, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if(response.status === 401) {
      setHasToken(false);
    }
    else if(!response.ok) {
      throw new Error("Error updating name. Item will not be saved");
    }
  } catch (error) {
    console.error(error);
  }
}

async function updateUrl(id, url, setHasToken) {
  const apiUrl = new URL(`${API}/updateUrl`)

  url.searchParams.append("id", id);
  url.searchParams.append("url", url);

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if(response.status === 401) {
      setHasToken(false);
    }
    else if(!response.ok) {
      throw new Error("Error updating url. Item will not be saved");
    }
  } catch (error) {
    console.error(error);
  }
}

export default MainPage;
