using UnityEngine;

public class Clue : MonoBehaviour
{
    void OnTriggerEnter(Collider other)
    {
        if (other.GetComponent<PlayerController>() != null && GameManager.Instance != null && !GameManager.Instance.Finished)
            GameManager.Instance.Message = "Rassemble les pièces et trouve la clé près des arbres.";
    }
}
